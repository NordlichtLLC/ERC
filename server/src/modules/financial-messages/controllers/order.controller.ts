import {
	Controller,
	Post,
	Body,
	Patch,
	Param,
	HttpException,
	HttpStatus,
	Get,
	Req,
	Query,
} from '@nestjs/common';
import { FinancialMessagesOrderService } from '../services/order.service.ts';
import * as OrderTypes from '../types/order.types.ts';
import * as DTO from '../dto/order.dto.ts';
import type { Request } from 'express';

@Controller('order')
export class FinancialMessagesOrderController {
	constructor(private readonly FinancialMessagesOrderService: FinancialMessagesOrderService) {}

	@Post()
	async create(
		@Body() dto: DTO.OrderCreateControllerDto,
	): Promise<OrderTypes.OrderCreateControllerResponseDto> {
		const { needsMeta, needsStatusCode, ...messageData } = dto;

		const meta = await this.FinancialMessagesOrderService.createMessage(messageData);

		const returnData = {
			...(needsStatusCode !== false && { statusCode: 200 }),
			...(needsMeta !== false && { meta: { newObject: meta.container } }),
			context: meta.context,
		};

		return returnData;
	}

	@Patch(':messageId/updateStatus/:status')
	async updateStatus(
		@Param() dtoParams: DTO.OrderSetStatusControllerParamDto,
		@Body() dtoBody: DTO.OrderSetStatusControllerBodyDto,
	): Promise<OrderTypes.OrderSetStatusControllerResponseDto> {
		const { needsStatusCode, executerId } = dtoBody;
		const { messageId, status } = dtoParams;

		let meta: OrderTypes.OrderSetStatusServiceMetaDto;

		switch (status) {
			case OrderTypes.OrderStatus.SENT:
				meta = await this.FinancialMessagesOrderService.setStatusSent({
					messageId,
					executerId,
				});
				break;
			case OrderTypes.OrderStatus.IN_PROCESS:
				meta = await this.FinancialMessagesOrderService.setStatusInProcess({
					messageId,
					executerId,
				});
				break;
			case OrderTypes.OrderStatus.REFUSE:
				meta = await this.FinancialMessagesOrderService.setStatusRefuse({
					messageId,
					executerId,
				});
				break;
			case OrderTypes.OrderStatus.CANCEL:
				meta = await this.FinancialMessagesOrderService.setStatusCancel({
					messageId,
					executerId,
				});
				break;
			case OrderTypes.OrderStatus.EXECUTED:
				meta = await this.FinancialMessagesOrderService.setStatusExecuted({
					messageId,
					executerId,
				});
				break;
			default: {
				throw new HttpException(
					`Unhandled status in controller`,
					HttpStatus.INTERNAL_SERVER_ERROR,
				);
			}
		}

		const returnData = {
			...(needsStatusCode !== false && { statusCode: 200 }),
			context: meta.context,
		};

		return returnData;
	}

	@Get('byId/:subjectId')
	async getById(
		@Param() dtoParams: DTO.OrderGetOneControllerParamDto,
		@Req() req: Request,
		@Query() dtoQuery: DTO.OrderGetOneControllerQueryDto,
	): Promise<OrderTypes.OrderGetOneControllerResponseDto> {
		const executerId: unknown = req.cookies.executerId;

		const parsedExecuterId = Number(executerId);

		if (!parsedExecuterId)
			throw new HttpException('Executer ID undefined', HttpStatus.BAD_REQUEST);
		// Переделать под нормальную работу сессий

		if (typeof parsedExecuterId !== 'number')
			throw new HttpException('ExecuterId must be a number', HttpStatus.BAD_REQUEST);

		const meta = await this.FinancialMessagesOrderService.getOne({
			subjectId: dtoParams.subjectId,
			executerId: parsedExecuterId,
		});

		const returnData = {
			...(dtoQuery.needsStatusCode !== false && { statusCode: 200 }),
			container: meta.container,
			context: meta.context,
		};

		return returnData;
	}

	@Get('by/:method/:subjectId')
	async getAllByMethod(
		@Param() dtoParams: DTO.OrderGetAllControllerParamDto,
		@Query() dtoQuery: DTO.OrderGetAllControllerQueryDto,
		@Req() req: Request,
	): Promise<OrderTypes.OrderGetAllControllerResponseDto> {
		const executerId: unknown = req.cookies.executerId;

		const parsedExecuterId = Number(executerId);

		if (!parsedExecuterId) throw new HttpException('', HttpStatus.BAD_REQUEST);
		// Переделать под нормальную работу сессий

		if (typeof parsedExecuterId !== 'number')
			throw new HttpException('ExecuterId must be a number', HttpStatus.BAD_REQUEST);

		const { needsStatusCode, limit, offset } = dtoQuery;
		const { subjectId, method } = dtoParams;

		const meta = await this.FinancialMessagesOrderService.getAll({
			by: method,
			subjectId,
			limit,
			offset,
			executerId: parsedExecuterId,
		});

		const returnData = {
			...(needsStatusCode !== false && { statusCode: 200 }),
			container: meta.container,
			context: meta.context,
		};

		return returnData;
	}
}
