/*
  AI analysis shapes — what the Python AI service returns, what the
  NestJS backend stores on the complaint (migration 005, jsonb
  `ai_analysis`), and what the frontend card renders. The AI service
  is a pure detector; the suggestion (category + department) is
  decided here, in one place, from the detections.
*/

export interface AiDetection {
  /** Model class code: D00/D10/D20/D40, or Bottle/Can/Paper/… */
  label: string;
  /** Plain-English name shown on the card. */
  display: string;
  confidence: number;
  bbox: { x_min: number; y_min: number; x_max: number; y_max: number };
}

export interface AiModelAnalysis {
  model: string;
  count: number;
  top_confidence: number | null;
  detections: AiDetection[];
}

/** The card's suggestion, or null when nothing was seen clearly. */
export interface AiSuggestion {
  category: string;
  department: string;
  confidence: number;
  /** Which detection drove the suggestion, in plain English. */
  reason: string;
}

/** Stored on public.complaints.ai_analysis (migration 005). */
export interface AiAnalysis {
  analyzedAt: string;
  roadDamage: AiModelAnalysis;
  litter: AiModelAnalysis;
  suggestion: AiSuggestion | null;
  /**
   * How the suggestion was decided (2026-12-01 decision layer):
   * 'suggested' — one model cleared the bar with a clear margin;
   * 'uncertain' — both models fired too closely to call, so no
   * suggestion is made and the officer decides; 'none' — nothing
   * cleared the bar. Optional so analyses stored before this
   * field existed still render.
   */
  decision?: {
    outcome: 'suggested' | 'uncertain' | 'none';
    reason: string;
  };
}

export interface AnalyzeResult {
  complaintId: string;
  status: string;
  analysis: AiAnalysis;
  /** True when a stored analysis was returned instead of re-running. */
  alreadyAnalysed: boolean;
}

export interface AiServiceStatus {
  /** AI_SERVICE_URL is set on the backend. */
  configured: boolean;
  /** The AI service answered its /health check. */
  reachable: boolean;
  models: { road_damage: boolean; litter: boolean } | null;
}
