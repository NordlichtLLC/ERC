import { Module } from '@nestjs/common';
import { FinancialMessagesOrderController } from './controllers/order.controller.ts';
import { FinancialMessagesOrderService } from './services/order.service.ts';
import { FinancialMessagesOrderRepository } from './repositories/order.repository.ts';
import { SequelizeModule } from '@nestjs/sequelize';
import { Order } from './models/order.model.ts';
import { FinancialMessagesEmployeeRepository } from './repositories/employee.repository.ts';
import { Employee } from './models/employee.model.ts';
import { FinancialMessagesEmployeeService } from './services/employee.service.ts';
import { FinancialMessagesEmployeeController } from './controllers/employee.controller.ts';

@Module({
	imports: [SequelizeModule.forFeature([Order, Employee])],
	controllers: [FinancialMessagesOrderController, FinancialMessagesEmployeeController],
	providers: [
		FinancialMessagesOrderService,
		FinancialMessagesOrderRepository,
		FinancialMessagesEmployeeRepository,
		FinancialMessagesEmployeeService,
	],
})
export class FinancialMessagesModule {}
