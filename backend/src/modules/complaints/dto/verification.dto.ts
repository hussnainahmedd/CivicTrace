import { IsIn } from 'class-validator';

export const VERIFICATION_ACTIONS = ['confirm', 'dispute'] as const;

export type VerificationAction = (typeof VERIFICATION_ACTIONS)[number];

/*
  VerificationDto — Day 4 (citizen verification). The citizen's
  verdict on a Resolved complaint: confirm the fix (→ Verified) or
  dispute it (→ Reopened, back in the department queue). Anything
  else is rejected by the global ValidationPipe.
*/
export class VerificationDto {
  @IsIn(VERIFICATION_ACTIONS)
  action!: VerificationAction;
}
