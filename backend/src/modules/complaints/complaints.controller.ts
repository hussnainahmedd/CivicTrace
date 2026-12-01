import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import {
  SupabaseAuthGuard,
  type AuthenticatedUser,
} from '../../common/guards/supabase-auth.guard';
import { VerificationDto } from './dto/verification.dto';
import {
  ComplaintsService,
  type PublicMapFeed,
  type VerificationResult,
} from './complaints.service';

/*
  ComplaintsController — the citizen's verdict and the public map.
  POST /complaints/:id/verification   confirm/dispute (owner only)
  GET  /map/complaints                privacy-safe public feed
  Verification is guarded (401 without a token) and owner-checked
  in the service; the map feed is public by design and exposes
  location + category + status only (migration 006's view).
*/
@Controller()
export class ComplaintsController {
  constructor(private readonly complaintsService: ComplaintsService) {}

  @Post('complaints/:id/verification')
  @UseGuards(SupabaseAuthGuard)
  async verify(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: VerificationDto,
  ): Promise<VerificationResult> {
    return this.complaintsService.verifyComplaint(user, id, body.action);
  }

  @Get('map/complaints')
  async publicMap(): Promise<PublicMapFeed> {
    return this.complaintsService.getPublicMap();
  }
}
