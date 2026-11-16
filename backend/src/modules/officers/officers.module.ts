import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { OfficersController } from './officers.controller';
import { OfficersService } from './officers.service';

/*
  OfficersModule — Week 8 (modules + dependency injection).
  Imports AuthModule to reuse AuthService: one place in the whole
  backend knows how a caller's profile is read.
*/
@Module({
  imports: [AuthModule],
  controllers: [OfficersController],
  providers: [OfficersService],
})
export class OfficersModule {}
