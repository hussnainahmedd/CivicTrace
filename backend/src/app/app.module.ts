import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AuthModule } from '../modules/auth/auth.module';
import { AppController } from './app.controller';

/*
  AppModule — Week 8 (NestJS dependency injection): the root module
  that wires configuration and every feature module together.
*/
@Module({
  imports: [ConfigModule.forRoot({ isGlobal: true }), AuthModule],
  controllers: [AppController],
})
export class AppModule {}
