import { Injectable } from '@nestjs/common';
import { FinancialMessagesOrderRepository } from '../repositories/order.repository.ts';
import * as OrderType from '../types/order.types.ts';

@Injectable()
export class FinancialMessagesOrderService {
	constructor(
		private readonly FinancialMessagesOrderRepository: FinancialMessagesOrderRepository,
	) {}

	async createMessage(
		dto: OrderType.OrderCreateServiceParamsDto,
	): Promise<OrderType.OrderCreateServiceMetaDto> {
		// Получить ID организации через сервис организаций, если не нашел, выбросить HttpException
		const tempOrganizationId = 0;

		// Найти филиал по ID через сервис филиалов, если не нашел, выбросить HttpException
		// Если есть ID сотрудника, найти его через сервис сотрудников, если не нашел, выбросить HttpException

		const newMessage = await this.FinancialMessagesOrderRepository.create({
			...dto,
			organizationId: tempOrganizationId,
			status: OrderType.OrderStatus.SENT,
		});

		return {
			context: `Financial Message from Order with id ${newMessage.id ?? 'UNDEFINED'} has been created`,
			newMessageObject: newMessage,
		};
	}
}
