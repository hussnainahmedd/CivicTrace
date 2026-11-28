import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Query,
  UseGuards,
} from '@nestjs/common';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import {
  SupabaseAuthGuard,
  type AuthenticatedUser,
} from '../../common/guards/supabase-auth.guard';
import { QueueQueryDto } from './dto/queue-query.dto';
import { UpdateStatusDto } from './dto/update-status.dto';
import {
  OfficersService,
  type OfficerComplaintDetail,
  type OfficerQueue,
} from './officers.service';

/*
  OfficersController — the department side's backend.
  GET   /officer/queue                    the caller's department queue
  GET   /officer/queue?status=…           filtered to one lifecycle status
  GET   /officer/complaints/:id           one complaint + its history
  PATCH /officer/complaints/:id/status    one validated status move
  Guard first (401 without a token), officer role second (403 for
  citizens), department scope always — enforced again by RLS.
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

  @Get('complaints/:id')
  async complaintDetail(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<OfficerComplaintDetail> {
    return this.officersService.getComplaintDetail(user, id);
  }

  @Patch('complaints/:id/status')
  async updateStatus(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: UpdateStatusDto,
  ): Promise<OfficerComplaintDetail> {
    return this.officersService.updateComplaintStatus(user, id, body.status);
  }
}
