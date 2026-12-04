import { Module } from '@nestjs/common';
import { AppController } from './app.controller.ts';
import { AppService } from './app.service.ts';
import { TestServiceService } from './test-service/test-service.service.ts';

@Module({
	imports: [],
	controllers: [AppController],
	providers: [AppService, TestServiceService],
})
export class AppModule {}
