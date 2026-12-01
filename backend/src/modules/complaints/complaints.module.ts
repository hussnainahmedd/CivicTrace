import { Module } from '@nestjs/common';
import { ComplaintsController } from './complaints.controller';
import { ComplaintsService } from './complaints.service';

/*
  ComplaintsModule — citizen verification (Day 4) and the public
  map feed (Day 5). No AuthModule import needed: verification
  proves ownership from the complaint row itself, under RLS.
*/
@Module({
  controllers: [ComplaintsController],
  providers: [ComplaintsService],
})
export class ComplaintsModule {}
