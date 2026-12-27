import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';

import { Account } from './models/account.model.ts';
import { AccountController } from './controllers/account.controller.ts';
import { AccountsService } from './services/account.service.ts';
import { AccountsRepository } from './repositories/account.repository.ts';

@Module({
	imports: [SequelizeModule.forFeature([Account])],
	controllers: [AccountController],
	providers: [AccountsService, AccountsRepository],
	exports: [AccountsService],
})
export class AccountModule {}
