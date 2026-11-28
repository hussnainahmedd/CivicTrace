import { IsIn } from 'class-validator';
import { COMPLAINT_STATUSES, type ComplaintStatus } from './queue-query.dto';

/*
  UpdateStatusDto — Day 3 (officer status actions). The body carries
  exactly one lifecycle status; the service then checks whether that
  move is legal from the complaint's current status. Anything outside
  the database enum is rejected by the global ValidationPipe first.
*/
export class UpdateStatusDto {
  @IsIn(COMPLAINT_STATUSES)
  status!: ComplaintStatus;
}
