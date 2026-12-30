import { Global, Module } from '@nestjs/common';
import { SessionController } from './controllers/session.controller.ts';
import { SessionsService } from './services/session.service.ts';
import { AccountModule } from '../accounts/account.module.ts';

@Global()
@Module({
	imports: [AccountModule],
	controllers: [SessionController],
	providers: [SessionsService],
	exports: [SessionsService],
})
export class AuthenticationModule {}
