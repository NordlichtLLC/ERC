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
import { FinancialMessagesSaleService } from '../services/sale.service.ts';
import * as SaleTypes from '../types/sale.types.ts';
import * as DTO from '../dto/sale.dto.ts';
import type { Request } from 'express';

@Controller('sale')
export class FinancialMessagesSaleController {
	constructor(private readonly FinancialMessagesSaleService: FinancialMessagesSaleService) {}

	@Post()
	async create(
		@Body() dto: DTO.SaleCreateControllerDto,
	): Promise<SaleTypes.SaleCreateControllerResponseDto> {
		const { needsMeta, needsStatusCode, ...messageData } = dto;

		const meta = await this.FinancialMessagesSaleService.createMessage(messageData);

		const returnData = {
			...(needsStatusCode !== false && { statusCode: 200 }),
			...(needsMeta !== false && { meta: { newObject: meta.container } }),
			context: meta.context,
		};

		return returnData;
	}

	@Patch(':messageId/updateStatus/:status')
	async updateStatus(
		@Param() dtoParams: DTO.SaleSetStatusControllerParamDto,
		@Body() dtoBody: DTO.SaleSetStatusControllerBodyDto,
	): Promise<SaleTypes.SaleSetStatusControllerResponseDto> {
		const { needsStatusCode, executerId } = dtoBody;
		const { messageId, status } = dtoParams;

		let meta: SaleTypes.SaleSetStatusServiceMetaDto;

		switch (status) {
			case SaleTypes.SaleStatus.SENT:
				meta = await this.FinancialMessagesSaleService.setStatusSent({
					messageId,
					executerId,
				});
				break;
			case SaleTypes.SaleStatus.IN_PROCESS:
				meta = await this.FinancialMessagesSaleService.setStatusInProcess({
					messageId,
					executerId,
				});
				break;
			case SaleTypes.SaleStatus.REFUSE:
				meta = await this.FinancialMessagesSaleService.setStatusRefuse({
					messageId,
					executerId,
				});
				break;
			case SaleTypes.SaleStatus.CANCEL:
				meta = await this.FinancialMessagesSaleService.setStatusCancel({
					messageId,
					executerId,
				});
				break;
			case SaleTypes.SaleStatus.EXECUTED:
				meta = await this.FinancialMessagesSaleService.setStatusExecuted({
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
		@Param() dtoParams: DTO.SaleGetOneControllerParamDto,
		@Req() req: Request,
		@Query() dtoQuery: DTO.SaleGetOneControllerQueryDto,
	): Promise<SaleTypes.SaleGetOneControllerResponseDto> {
		const executerId: unknown = req.cookies.executerId;

		const parsedExecuterId = Number(executerId);

		if (!parsedExecuterId)
			throw new HttpException('Executer ID undefined', HttpStatus.BAD_REQUEST);
		// Переделать под нормальную работу сессий

		if (typeof parsedExecuterId !== 'number')
			throw new HttpException('ExecuterId must be a number', HttpStatus.BAD_REQUEST);

		const meta = await this.FinancialMessagesSaleService.getOne({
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
		@Param() dtoParams: DTO.SaleGetAllControllerParamDto,
		@Query() dtoQuery: DTO.SaleGetAllControllerQueryDto,
		@Req() req: Request,
	): Promise<SaleTypes.SaleGetAllControllerResponseDto> {
		const executerId: unknown = req.cookies.executerId;

		const parsedExecuterId = Number(executerId);

		if (!parsedExecuterId) throw new HttpException('', HttpStatus.BAD_REQUEST);
		// Переделать под нормальную работу сессий

		if (typeof parsedExecuterId !== 'number')
			throw new HttpException('ExecuterId must be a number', HttpStatus.BAD_REQUEST);

		const { needsStatusCode, limit, offset } = dtoQuery;
		const { subjectId, method } = dtoParams;

		const meta = await this.FinancialMessagesSaleService.getAll({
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
