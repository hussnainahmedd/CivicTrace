import { IsIn, IsOptional } from 'class-validator';

export const COMPLAINT_STATUSES = [
  'submitted',
  'ai_analysed',
  'reviewed',
  'assigned',
  'in_progress',
  'resolved',
  'verified',
  'rejected',
  'reopened',
  'duplicate',
  'under_review',
] as const;

export type ComplaintStatus = (typeof COMPLAINT_STATUSES)[number];

/*
  QueueQueryDto — Week 9 (DTOs + validation). The queue can be
  filtered to one lifecycle status; anything outside the enum is
  rejected by the global ValidationPipe before it reaches us.
*/
export class QueueQueryDto {
  @IsOptional()
  @IsIn(COMPLAINT_STATUSES)
  status?: ComplaintStatus;
}
