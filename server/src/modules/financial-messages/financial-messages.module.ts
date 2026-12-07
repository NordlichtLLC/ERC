import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';

import { Employee } from './models/employee.model.ts';
import { Order } from './models/order.model.ts';
import { Sale } from './models/sale.model.ts';

import { FinancialMessagesOrderController } from './controllers/order.controller.ts';
import { FinancialMessagesOrderService } from './services/order.service.ts';
import { FinancialMessagesOrderRepository } from './repositories/order.repository.ts';

import { FinancialMessagesEmployeeRepository } from './repositories/employee.repository.ts';
import { FinancialMessagesEmployeeService } from './services/employee.service.ts';
import { FinancialMessagesEmployeeController } from './controllers/employee.controller.ts';

import { FinancialMessagesSaleController } from './controllers/sale.controller.ts';
import { FinancialMessagesSaleService } from './services/sale.service.ts';
import { FinancialMessagesSaleRepository } from './repositories/sale.repository.ts';

@Module({
	imports: [SequelizeModule.forFeature([Order, Employee, Sale])],
	controllers: [
		FinancialMessagesOrderController,
		FinancialMessagesEmployeeController,
		FinancialMessagesSaleController,
	],
	providers: [
		FinancialMessagesOrderService,
		FinancialMessagesOrderRepository,
		FinancialMessagesEmployeeService,
		FinancialMessagesEmployeeRepository,
		FinancialMessagesSaleService,
		FinancialMessagesSaleRepository,
	],
})
export class FinancialMessagesModule {}
