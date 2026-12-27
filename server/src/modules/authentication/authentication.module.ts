import { Module } from '@nestjs/common';
import { SessionController } from './controllers/session.controller.ts';
import { SessionsService } from './services/session.service.ts';
import { AccountsService } from '../accounts/services/account.service.ts';

@Module({
	imports: [],
	controllers: [SessionController],
	providers: [SessionsService, AccountsService],
	exports: [],
})
export class AuthenticationModule {}
