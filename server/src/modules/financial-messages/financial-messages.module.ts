import { Module } from '@nestjs/common';
import { FinancialMessagesOrderController } from './controllers/order.controller.ts';
import { FinancialMessagesOrderService } from './services/order.service.ts';
import { FinancialMessagesOrderRepository } from './repositories/order.repository.ts';
import { SequelizeModule } from '@nestjs/sequelize';
import { Order } from './models/order.model.ts';

@Module({
	imports: [SequelizeModule.forFeature([Order])],
	controllers: [FinancialMessagesOrderController],
	providers: [FinancialMessagesOrderService, FinancialMessagesOrderRepository],
})
export class FinancialMessagesModule {}
