import {
  BadRequestException,
  ConflictException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { AuthenticatedUser } from '../../common/guards/supabase-auth.guard';
import type {
  AiAnalysis,
  AiModelAnalysis,
  AiServiceStatus,
  AiSuggestion,
  AnalyzeResult,
} from './dto/analysis.dto';

/*
  AiAnalysisService — the AI suggestion card's backend (Day 2 of the
  daily build, 2026-11-17). Flow, end to end:

    citizen's photo (private complaint-photos bucket)
      -> this service fetches it through a short-lived signed URL
         (the caller's own token, so RLS still applies)
      -> POSTs the bytes to the Python AI service (ai/service/,
         FastAPI + onnxruntime on Render)
      -> turns the two models' detections into one suggested
         category + department — or no suggestion, honestly, when
         nothing was seen clearly
      -> stores the result on the complaint (migration 005) and
         advances Submitted -> AI Analysed (migration 004's trigger
         writes the history row)

  The AI service URL comes from AI_SERVICE_URL; until the owner
  creates that Render service and sets the variable, every call
  fails honestly with 503 instead of pretending an AI looked.
  Idempotent: a complaint that already carries an analysis returns
  the stored result and never re-runs the models.
*/

const COMPLAINT_PHOTOS_BUCKET = 'complaint-photos';
/** A suggestion needs a detection at least this confident. */
const SUGGESTION_MIN_CONFIDENCE = 0.35;
/** Render's free tier sleeps ~15 idle minutes; the first call after
    a quiet spell needs ~30-50 s to wake, plus inference. */
const AI_TIMEOUT_MS = 120_000;
const HEALTH_TIMEOUT_MS = 5_000;

interface AiServiceResponse {
  road_damage?: Partial<AiModelAnalysis>;
  litter?: Partial<AiModelAnalysis>;
}

@Injectable()
export class AiAnalysisService {
  constructor(private readonly config: ConfigService) {}

  private clientFor(user: AuthenticatedUser): SupabaseClient | null {
    const supabaseUrl = this.config.get<string>('SUPABASE_URL');
    const anonKey = this.config.get<string>('SUPABASE_ANON_KEY');
    if (!supabaseUrl || !anonKey) return null;
    return createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: `Bearer ${user.accessToken}` } },
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }

  private aiServiceUrl(): string | null {
    const url = this.config.get<string>('AI_SERVICE_URL');
    return url ? url.replace(/\/+$/, '') : null;
  }

  /** Is the AI service configured, and does it answer /health? */
  async getStatus(): Promise<AiServiceStatus> {
    const url = this.aiServiceUrl();
    if (!url) {
      return { configured: false, reachable: false, models: null };
    }
    try {
      const response = await fetch(`${url}/health`, {
        signal: AbortSignal.timeout(HEALTH_TIMEOUT_MS),
      });
      if (!response.ok) {
        return { configured: true, reachable: false, models: null };
      }
      const body = (await response.json()) as {
        models?: { road_damage: boolean; litter: boolean };
      };
      return {
        configured: true,
        reachable: true,
        models: body.models ?? null,
      };
    } catch {
      return { configured: true, reachable: false, models: null };
    }
  }

  /** Analyse one of the caller's own complaints. RLS hides anyone
      else's row, so a foreign id reads as "not found", honestly. */
  async analyzeComplaint(
    user: AuthenticatedUser,
    complaintId: string,
  ): Promise<AnalyzeResult> {
    const client = this.clientFor(user);
    if (!client) {
      throw new ServiceUnavailableException('The database is not configured.');
    }

    const { data: complaint, error } = await client
      .from('complaints')
      .select('id, status, category, department, photo_url, ai_analysis')
      .eq('id', complaintId)
      .maybeSingle();

    if (error) {
      if (error.message.includes('ai_analysis')) {
        throw new ServiceUnavailableException(
          'Migration 005 (the ai_analysis column) has not run yet — the owner runs it in the Supabase SQL Editor.',
        );
      }
      throw new InternalServerErrorException(
        'The complaints database did not answer.',
      );
    }
    if (!complaint) {
      throw new NotFoundException(
        'No complaint with that id belongs to you.',
      );
    }

    // Already analysed: return the stored result, never re-run.
    if (complaint.ai_analysis) {
      return {
        complaintId: complaint.id as string,
        status: complaint.status as string,
        analysis: complaint.ai_analysis as AiAnalysis,
        alreadyAnalysed: true,
      };
    }

    if (
      complaint.status !== 'submitted' &&
      complaint.status !== 'ai_analysed'
    ) {
      throw new ConflictException(
        'This complaint is already past the AI step, so it cannot be analysed again.',
      );
    }
    if (!complaint.photo_url) {
      throw new BadRequestException(
        'This complaint has no photo, so the AI has nothing to read.',
      );
    }

    const aiUrl = this.aiServiceUrl();
    if (!aiUrl) {
      throw new ServiceUnavailableException(
        'The AI service is not connected yet — the owner creates it on Render and sets AI_SERVICE_URL on this backend.',
      );
    }

    const photoBytes = await this.fetchPhotoBytes(client, complaint.photo_url);
    const raw = await this.callAiService(aiUrl, photoBytes);
    const analysis = this.buildAnalysis(raw);

    const nextStatus =
      complaint.status === 'submitted' ? 'ai_analysed' : complaint.status;
    const { error: updateError } = await client
      .from('complaints')
      .update({ ai_analysis: analysis, status: nextStatus })
      .eq('id', complaint.id);
    if (updateError) {
      if (updateError.message.includes('ai_analysis')) {
        throw new ServiceUnavailableException(
          'Migration 005 (the ai_analysis column) has not run yet — the owner runs it in the Supabase SQL Editor.',
        );
      }
      throw new InternalServerErrorException(
        'The AI read your photo, but the result could not be saved.',
      );
    }

    return {
      complaintId: complaint.id as string,
      status: nextStatus,
      analysis,
      alreadyAnalysed: false,
    };
  }

  /** The photo, fetched through a short-lived signed URL — the
      bucket is private, so the AI service never gets a public link. */
  private async fetchPhotoBytes(
    client: SupabaseClient,
    photoPath: string,
  ): Promise<Buffer> {
    const { data, error } = await client.storage
      .from(COMPLAINT_PHOTOS_BUCKET)
      .createSignedUrl(photoPath, 300);
    if (error || !data?.signedUrl) {
      throw new ServiceUnavailableException(
        'The photo could not be read from storage.',
      );
    }
    const response = await fetch(data.signedUrl, {
      signal: AbortSignal.timeout(AI_TIMEOUT_MS),
    });
    if (!response.ok) {
      throw new ServiceUnavailableException(
        'The photo could not be read from storage.',
      );
    }
    return Buffer.from(await response.arrayBuffer());
  }

  /** One multipart call to the Python AI service. */
  private async callAiService(
    aiUrl: string,
    photoBytes: Buffer,
  ): Promise<AiServiceResponse> {
    const form = new FormData();
    form.append(
      'image',
      new Blob([new Uint8Array(photoBytes)], { type: 'image/jpeg' }),
      'photo.jpg',
    );
    const headers: Record<string, string> = {};
    const token = this.config.get<string>('AI_SERVICE_TOKEN');
    if (token) headers['X-AI-Service-Token'] = token;

    let response: Response;
    try {
      response = await fetch(`${aiUrl}/analyze`, {
        method: 'POST',
        headers,
        body: form,
        signal: AbortSignal.timeout(AI_TIMEOUT_MS),
      });
    } catch {
      throw new ServiceUnavailableException(
        'The AI service did not answer — it may be waking up from sleep. Try again in a moment.',
      );
    }
    if (response.status === 401) {
      throw new ServiceUnavailableException(
        'The AI service rejected this backend — its token does not match.',
      );
    }
    if (response.status === 503) {
      throw new ServiceUnavailableException(
        'The AI service is up but its models did not load.',
      );
    }
    if (!response.ok) {
      throw new ServiceUnavailableException(
        `The AI service answered ${response.status}.`,
      );
    }
    return (await response.json()) as AiServiceResponse;
  }

  /** Detections -> one suggestion (or none). Decision layer
      (2026-12-01): a suggestion needs the winning model at ≥ 0.35
      AND a clear margin — when the other model also fired at
      ≥ 0.30 within 10 points, the call is too close to make, so
      no suggestion is stored and the officer decides. A lone
      winner is labelled by strength (strong ≥ 0.60, otherwise
      moderate) so the card never oversells a borderline read. */
  private buildAnalysis(raw: AiServiceResponse): AiAnalysis {
    const roadDamage = this.normalizeModel(raw.road_damage, 'road_damage');
    const litter = this.normalizeModel(raw.litter, 'litter');

    const roadTop = roadDamage.top_confidence ?? 0;
    const litterTop = litter.top_confidence ?? 0;
    const winnerIsRoad = roadTop >= litterTop;
    const winnerTop = winnerIsRoad ? roadTop : litterTop;
    const otherTop = winnerIsRoad ? litterTop : roadTop;
    const margin = winnerTop - otherTop;

    let suggestion: AiSuggestion | null = null;
    let decision: AiAnalysis['decision'];

    if (winnerTop >= SUGGESTION_MIN_CONFIDENCE && otherTop >= 0.3 && margin < 0.1) {
      decision = {
        outcome: 'uncertain',
        reason: `Both models fired too closely to call — road damage ${Math.round(roadTop * 100)}%, litter ${Math.round(litterTop * 100)}%. No suggestion is made; the officer decides.`,
      };
    } else if (winnerTop >= SUGGESTION_MIN_CONFIDENCE) {
      const strength = winnerTop >= 0.6 ? 'strong signal' : 'moderate signal';
      if (winnerIsRoad) {
        const top = roadDamage.detections[0];
        suggestion = {
          category: 'road_damage',
          department: 'Roads & Infrastructure',
          confidence: roadTop,
          reason: `Road damage spotted: ${top.display} at ${Math.round(roadTop * 100)}% confidence (${strength}).`,
        };
      } else {
        const top = litter.detections[0];
        suggestion = {
          category: 'litter',
          department: 'Waste Management',
          confidence: litterTop,
          reason: `Litter spotted: ${top.display} at ${Math.round(litterTop * 100)}% confidence (${strength}).`,
        };
      }
      decision = {
        outcome: 'suggested',
        reason:
          otherTop > 0
            ? `The winning model cleared the ${Math.round(SUGGESTION_MIN_CONFIDENCE * 100)}% bar with a ${Math.round(margin * 100)}-point margin over the other model.`
            : `Only one model fired, clearing the ${Math.round(SUGGESTION_MIN_CONFIDENCE * 100)}% bar — a single-model signal, so the officer's check matters.`,
      };
    } else {
      decision = {
        outcome: 'none',
        reason:
          winnerTop >= 0.3
            ? `The best match was ${Math.round(winnerTop * 100)}% — below the ${Math.round(SUGGESTION_MIN_CONFIDENCE * 100)}% bar for a suggestion.`
            : 'Neither model saw anything clearly enough to suggest from.',
      };
    }

    return {
      analyzedAt: new Date().toISOString(),
      roadDamage,
      litter,
      suggestion,
      decision,
    };
  }

  private normalizeModel(
    raw: Partial<AiModelAnalysis> | undefined,
    model: string,
  ): AiModelAnalysis {
    const detections = Array.isArray(raw?.detections)
      ? raw.detections.filter((d) => d && typeof d.confidence === 'number')
      : [];
    return {
      model,
      count: detections.length,
      top_confidence:
        detections.length > 0
          ? Math.max(...detections.map((d) => d.confidence))
          : null,
      detections,
    };
  }
}
