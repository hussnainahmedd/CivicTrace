import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { AdminController } from './admin.controller';
import { AdminService } from './admin.service';

/*
  AdminModule — admin console (Day 6), user management (Day 7)
  and analytics (Day 8). Imports AuthModule for the one profile
  reader, same as OfficersModule.
*/
@Module({
  imports: [AuthModule],
  controllers: [AdminController],
  providers: [AdminService],
})
export class AdminModule {}
