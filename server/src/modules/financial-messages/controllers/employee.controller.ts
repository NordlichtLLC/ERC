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
import { FinancialMessagesEmployeeService } from '../services/employee.service.ts';
import * as EmployeeTypes from '../types/employee.types.ts';
import * as DTO from '../dto/employee.dto.ts';
import type { Request } from 'express';

@Controller('employee')
export class FinancialMessagesEmployeeController {
	constructor(
		private readonly FinancialMessagesEmployeeService: FinancialMessagesEmployeeService,
	) {}

	@Post()
	async create(
		@Body() dto: DTO.EmployeeCreateControllerDto,
	): Promise<EmployeeTypes.EmployeeCreateControllerResponseDto> {
		const { needsMeta, needsStatusCode, ...messageData } = dto;

		const meta = await this.FinancialMessagesEmployeeService.createMessage(messageData);

		const returnData = {
			...(needsStatusCode !== false && { statusCode: 200 }),
			...(needsMeta !== false && { meta: { newObject: meta.container } }),
			context: meta.context,
		};

		return returnData;
	}

	@Patch(':messageId/updateStatus/:status')
	async updateStatus(
		@Param() dtoParams: DTO.EmployeeSetStatusControllerParamDto,
		@Body() dtoBody: DTO.EmployeeSetStatusControllerBodyDto,
	): Promise<EmployeeTypes.EmployeeSetStatusControllerResponseDto> {
		const { needsStatusCode, executerId } = dtoBody;
		const { messageId, status } = dtoParams;

		let meta: EmployeeTypes.EmployeeSetStatusServiceMetaDto;

		switch (status) {
			case EmployeeTypes.EmployeeStatus.SENT:
				meta = await this.FinancialMessagesEmployeeService.setStatusSent({
					messageId,
					executerId,
				});
				break;
			case EmployeeTypes.EmployeeStatus.IN_PROCESS:
				meta = await this.FinancialMessagesEmployeeService.setStatusInProcess({
					messageId,
					executerId,
				});
				break;
			case EmployeeTypes.EmployeeStatus.REFUSE:
				meta = await this.FinancialMessagesEmployeeService.setStatusRefuse({
					messageId,
					executerId,
				});
				break;
			case EmployeeTypes.EmployeeStatus.CANCEL:
				meta = await this.FinancialMessagesEmployeeService.setStatusCancel({
					messageId,
					executerId,
				});
				break;
			case EmployeeTypes.EmployeeStatus.EXECUTED:
				meta = await this.FinancialMessagesEmployeeService.setStatusExecuted({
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
		@Param() dtoParams: DTO.EmployeeGetOneControllerParamDto,
		@Req() req: Request,
		@Query() dtoQuery: DTO.EmployeeGetOneControllerQueryDto,
	): Promise<EmployeeTypes.EmployeeGetOneControllerResponseDto> {
		const executerId: unknown = req.cookies.executerId;

		const parsedExecuterId = Number(executerId);

		if (!parsedExecuterId)
			throw new HttpException('Executer ID undefined', HttpStatus.BAD_REQUEST);
		// Переделать под нормальную работу сессий

		if (typeof parsedExecuterId !== 'number')
			throw new HttpException('ExecuterId must be a number', HttpStatus.BAD_REQUEST);

		const meta = await this.FinancialMessagesEmployeeService.getOne({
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
		@Param() dtoParams: DTO.EmployeeGetAllControllerParamDto,
		@Query() dtoQuery: DTO.EmployeeGetAllControllerQueryDto,
		@Req() req: Request,
	): Promise<EmployeeTypes.EmployeeGetAllControllerResponseDto> {
		const executerId: unknown = req.cookies.executerId;

		const parsedExecuterId = Number(executerId);

		if (!parsedExecuterId) throw new HttpException('', HttpStatus.BAD_REQUEST);
		// Переделать под нормальную работу сессий

		if (typeof parsedExecuterId !== 'number')
			throw new HttpException('ExecuterId must be a number', HttpStatus.BAD_REQUEST);

		const { needsStatusCode, limit, offset } = dtoQuery;
		const { subjectId, method } = dtoParams;

		const meta = await this.FinancialMessagesEmployeeService.getAll({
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
