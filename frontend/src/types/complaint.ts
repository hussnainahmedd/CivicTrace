/*
  Complaint — the shape of one row of public.complaints
  (migration 002) plus the display metadata the UI needs.
  The status list mirrors the database enum and the public
  lifecycle: Submitted → AI Analysed → Reviewed → Assigned →
  In Progress → Resolved → Verified.
*/

import type { AiAnalysis } from './aiAnalysis';

export type ComplaintStatus =
  | 'submitted'
  | 'ai_analysed'
  | 'reviewed'
  | 'assigned'
  | 'in_progress'
  | 'resolved'
  | 'verified'
  | 'rejected'
  | 'reopened'
  | 'duplicate'
  | 'under_review';

export interface Complaint {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  category: string;
  department: string;
  status: ComplaintStatus;
  latitude: number | null;
  longitude: number | null;
  area_label: string | null;
  photo_url: string | null;
  /** The AI suggestion card's stored result (migration 005); null until analysed. */
  ai_analysis: AiAnalysis | null;
  created_at: string;
  updated_at: string;
}

/** One recorded status change (migration 004's trigger writes these). */
export interface ComplaintStatusHistory {
  id: string;
  complaint_id: string;
  from_status: ComplaintStatus | null;
  to_status: ComplaintStatus;
  changed_by: string | null;
  note: string | null;
  created_at: string;
}

export const STATUS_META: Record<
  ComplaintStatus,
  { label: string; chip: string; dot: string }
> = {
  submitted: { label: 'Submitted', chip: 'bg-navy/10 text-navy', dot: 'bg-navy' },
  ai_analysed: { label: 'AI Analysed', chip: 'bg-brand-tint text-brand-dark', dot: 'bg-brand' },
  reviewed: { label: 'Reviewed', chip: 'bg-navy/10 text-navy', dot: 'bg-navy' },
  assigned: { label: 'Assigned', chip: 'bg-[#f6ead3] text-status-amber', dot: 'bg-status-amber' },
  in_progress: { label: 'In Progress', chip: 'bg-[#f6ead3] text-status-amber', dot: 'bg-status-amber' },
  resolved: { label: 'Resolved', chip: 'bg-brand-tint text-brand-dark', dot: 'bg-brand' },
  verified: { label: 'Verified', chip: 'bg-brand text-white', dot: 'bg-brand' },
  rejected: { label: 'Rejected', chip: 'bg-[#f7e3e2] text-status-red', dot: 'bg-status-red' },
  reopened: { label: 'Reopened', chip: 'bg-[#f7e3e2] text-status-red', dot: 'bg-status-red' },
  duplicate: { label: 'Duplicate', chip: 'bg-line/60 text-muted', dot: 'bg-muted' },
  under_review: { label: 'Under Review', chip: 'bg-[#f6ead3] text-status-amber', dot: 'bg-status-amber' },
};

/** Statuses that mean the complaint is still moving through the system. */
export const ACTIVE_STATUSES: ComplaintStatus[] = [
  'submitted',
  'ai_analysed',
  'reviewed',
  'assigned',
  'in_progress',
  'under_review',
  'reopened',
];

/*
  Map pin colours, one per status. Lives here (not in PublicMap)
  so the map page's legend can use it without importing the map
  library — PublicMap itself is lazy-loaded, and the legend must
  paint with the shell.
*/
export const STATUS_PIN_COLORS: Record<ComplaintStatus, string> = {
  submitted: '#8f5510',
  ai_analysed: '#8f5510',
  reviewed: '#8f5510',
  assigned: '#087e78',
  in_progress: '#087e78',
  resolved: '#1f7a4d',
  verified: '#183747',
  rejected: '#8a9aa8',
  reopened: '#a03a37',
  duplicate: '#8a9aa8',
  under_review: '#8f5510',
};

export const CATEGORY_LABELS: Record<string, string> = {
  road_damage: 'Road damage',
  litter: 'Litter & garbage',
  streetlight: 'Streetlight & electrical',
  water_supply: 'Water supply',
  drainage_sewerage: 'Drainage & sewerage',
  waste_management: 'Waste management',
  parks_environment: 'Parks & environment',
  traffic_safety: 'Traffic & road safety',
  building_property: 'Building & public property',
  sanitation: 'Sanitation',
  telecom_infrastructure: 'Telecom & public infrastructure',
  other: 'Other',
};

/** The ten proposed departments (proposal only — not official names). */
export const DEPARTMENTS: string[] = [
  'Roads & Infrastructure',
  'Electrical & Streetlight',
  'Waste Management',
  'Water Supply',
  'Drainage & Sewerage',
  'Parks & Environment',
  'Traffic & Road Safety',
  'Building & Public Property',
  'Sanitation & Public Facilities',
  'Telecommunications & Public Infrastructure',
];

/*
  Category → department routing, locked by the owner 2026-11-16.
  Litter and waste management both route to Waste Management;
  `other` falls back to Roads & Infrastructure, and the citizen
  can always override the department before submitting.
*/
export const CATEGORY_TO_DEPARTMENT: Record<string, string> = {
  road_damage: 'Roads & Infrastructure',
  streetlight: 'Electrical & Streetlight',
  litter: 'Waste Management',
  waste_management: 'Waste Management',
  water_supply: 'Water Supply',
  drainage_sewerage: 'Drainage & Sewerage',
  parks_environment: 'Parks & Environment',
  traffic_safety: 'Traffic & Road Safety',
  building_property: 'Building & Public Property',
  sanitation: 'Sanitation & Public Facilities',
  telecom_infrastructure: 'Telecommunications & Public Infrastructure',
  other: 'Roads & Infrastructure',
};

/** The public lifecycle, in order — the tracking timeline steps. */
export const LIFECYCLE_STEPS: ComplaintStatus[] = [
  'submitted',
  'ai_analysed',
  'reviewed',
  'assigned',
  'in_progress',
  'resolved',
  'verified',
];
