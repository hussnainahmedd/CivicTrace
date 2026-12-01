/*
  AI analysis types — the suggestion card's data, mirroring the
  backend's analysis DTO (backend/src/modules/ai-analysis/) and the
  ai_analysis jsonb column migration 005 stores on a complaint.
*/

export interface AiDetection {
  label: string;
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

export interface AiSuggestion {
  category: string;
  department: string;
  confidence: number;
  reason: string;
}

/** One stored analysis result (public.complaints.ai_analysis). */
export interface AiAnalysis {
  analyzedAt: string;
  roadDamage: AiModelAnalysis;
  litter: AiModelAnalysis;
  suggestion: AiSuggestion | null;
  /** Decision-layer outcome (2026-12-01); absent on older stored results. */
  decision?: {
    outcome: 'suggested' | 'uncertain' | 'none';
    reason: string;
  };
}

export interface AnalyzeResult {
  complaintId: string;
  status: string;
  analysis: AiAnalysis;
  alreadyAnalysed: boolean;
}

export interface AiServiceStatus {
  configured: boolean;
  reachable: boolean;
  models: { road_damage: boolean; litter: boolean } | null;
}
