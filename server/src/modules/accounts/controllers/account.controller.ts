import {
	Controller,
	Post,
	Body,
	HttpException,
	HttpStatus,
	Param,
	Req,
	Query,
	Get,
} from '@nestjs/common';
import { AccountsService } from '../services/account.service.ts';
import * as DTO from '../dto/account.dto.ts';
import * as AccountTypes from '../types/account.types.ts';
import type { Request } from 'express';

// Сделать тексты ошибок валидации в dto
// Сделать unit тесты сервисов
// Доделать эндпоинты контроллера

@Controller('employee')
export class FinancialMessagesEmployeeController {
	constructor(private readonly AccountsService: AccountsService) {}

	@Post('register')
	async register(
		@Body() dto: DTO.AccountRegisterControllerDto,
	): Promise<AccountTypes.AccountRegisterControllerResponseDto> {
		const { needsMeta, needsStatusCode, ...emailConfirmData } = dto;

		const meta = await this.AccountsService.register({
			emailConfirmId: emailConfirmData.emailConfirmId,
			emailConfirmToken: emailConfirmData.emailConfirmToken,
		});

		const returnData = {
			...(needsStatusCode !== false && { statusCode: 200 }),
			...(needsMeta !== false && { meta: { newObject: meta.container } }),
			context: meta.context,
		};

		return returnData;
	}

	@Get('byId/:infoType/:subjectId')
	async getById(
		@Param() dtoParam: DTO.AccountGetOneControllerParamDto,
		@Query() queryParam: DTO.AccountGetOneControllerQueryDto,
		@Req() req: Request,
	): Promise<AccountTypes.AccountGetOneControllerResponseDto> {
		const executerId = req.cookies.executerId;
		const { infoType, subjectId } = dtoParam;
		const { needsStatusCode } = queryParam;

		let hiddenInfo: { password: boolean; isBlocked: boolean };

		switch (infoType) {
			case AccountTypes.InfoType.PUBLIC:
				hiddenInfo = { password: true, isBlocked: true };
				break;
			case AccountTypes.InfoType.PRIVATE:
				hiddenInfo = { password: false, isBlocked: false };
				break;
			case AccountTypes.InfoType.FULL:
				hiddenInfo = { password: true, isBlocked: false };
				break;
			case AccountTypes.InfoType.ADMIN:
				hiddenInfo = { password: false, isBlocked: true };
				break;
			default:
				throw new HttpException(
					`Unhandled status in controller`,
					HttpStatus.INTERNAL_SERVER_ERROR,
				);
		}

		const meta = await this.AccountsService.getOne({ executerId, subjectId, hiddenInfo });

		const returnData = {
			...(needsStatusCode !== false && { statusCode: 200 }),
			container: meta.container,
			context: meta.context,
		};

		return returnData;
	}
}
