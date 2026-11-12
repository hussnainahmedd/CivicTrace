import { Controller, Get } from '@nestjs/common';

@Controller()
export class AppController {
  /** Liveness check — also the quickest way to confirm the API is up. */
  @Get('health')
  health(): { status: string; service: string } {
    return { status: 'ok', service: 'civictrace-api' };
  }
}
