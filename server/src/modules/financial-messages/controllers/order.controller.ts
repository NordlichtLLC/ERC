import { Controller, Post, Body } from '@nestjs/common';
import { FinancialMessagesOrderService } from '../services/order.service.ts';
import * as OrderTypes from '../types/order.types.ts';
import { OrderCreateControllerDto } from '../dto/order.dto.ts';

@Controller('financial-messages')
export class FinancialMessagesOrderController {
	constructor(private readonly FinancialMessagesOrderService: FinancialMessagesOrderService) {}

	@Post()
	async create(
		@Body() dto: OrderCreateControllerDto,
	): Promise<OrderTypes.OrderCreateControllerResponseDto> {
		const { needsMeta, needsStatusCode, ...messageData } = dto;

		const meta = await this.FinancialMessagesOrderService.createMessage(messageData);

		const returnData = {
			...(needsStatusCode !== false && { statusCode: 200 }),
			...(needsMeta !== false && { meta }),
		};

		return returnData;
	}
}
