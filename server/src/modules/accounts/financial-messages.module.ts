import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';

import { Account } from './models/account.model.ts';

@Module({
	imports: [SequelizeModule.forFeature([Account])],
	controllers: [],
	providers: [],
})
export class FinancialMessagesModule {}
