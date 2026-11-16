import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import {
  SupabaseAuthGuard,
  type AuthenticatedUser,
} from '../../common/guards/supabase-auth.guard';
import { QueueQueryDto } from './dto/queue-query.dto';
import { OfficersService, type OfficerQueue } from './officers.service';

/*
  OfficersController — the department queue's backend (Day 1).
  GET /officer/queue            the caller's department queue
  GET /officer/queue?status=…   filtered to one lifecycle status
  Guard first (401 without a token), officer role second (403 for
  citizens), department scope always — enforced again by RLS.
  Opening a single complaint and acting on it is a later build day.
*/
@Controller('officer')
@UseGuards(SupabaseAuthGuard)
export class OfficersController {
  constructor(private readonly officersService: OfficersService) {}

  @Get('queue')
  async queue(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: QueueQueryDto,
  ): Promise<OfficerQueue> {
    return this.officersService.getQueue(user, query.status);
  }
}
