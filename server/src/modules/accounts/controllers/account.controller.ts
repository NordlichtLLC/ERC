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
import { ReturnDataFactory } from '../../../utils/returnDataFactory.ts';

// Сделать тексты ошибок валидации в dto
// Сделать unit тесты сервисов
// Доделать эндпоинты контроллера

@Controller('account')
export class AccountController {
	constructor(private readonly AccountsService: AccountsService) {}

	@Post('register')
	async register(
		@Body() dto: DTO.AccountRegisterControllerDto,
	): Promise<AccountTypes.AccountRegisterControllerResponseDto> {
		const meta = await this.AccountsService.register({
			emailConfirmId: dto.emailConfirmId,
			emailConfirmToken: dto.emailConfirmToken,
		});

		const packed = ReturnDataFactory.pack(
			{
				statusCode: 201,
				context: meta.context,
				meta: { newObject: meta.container },
			},
			{ statusCode: dto.statusCode, meta: dto.meta },
		);

		return packed;
	}

	@Post('emailConfirm')
	async newEmailConfirm(@Body() dto: DTO.AccountNewEmailConfirmDto): Promise<AccountTypes.AccountNewEmailConfirmControllerResponseDto> {
		const meta = await this.AccountsService.newEmailConfirm({ accountData: dto.accountData });

		const packed = ReturnDataFactory.pack(
			{
				statusCode: 201,
				context: meta.context
			},
			{ statusCode: dto.statusCode },
		);

		return packed;
	}

	@Get('byId/:infoType/:subjectId')
	async getById(
		@Param() dtoParam: DTO.AccountGetOneControllerParamDto,
		@Query() queryParam: DTO.AccountGetOneControllerQueryDto,
		@Req() req: Request,
	): Promise<AccountTypes.AccountGetOneControllerResponseDto> {
		const executerId = Number(req.cookies.executerId);
		const { infoType, subjectId } = dtoParam;

		let hiddenInfo: { password: boolean; isBlocked: boolean };

		switch (infoType) {
			case AccountTypes.InfoType.PUBLIC:
				hiddenInfo = { password: false, isBlocked: false };
				break;
			case AccountTypes.InfoType.PRIVATE:
				hiddenInfo = { password: true, isBlocked: true };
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

		if(!executerId || typeof executerId !== 'number') throw new HttpException('Need executerId', HttpStatus.BAD_REQUEST)

		const meta = await this.AccountsService.getOne({ executerId, subjectId, hiddenInfo });

		const packed = ReturnDataFactory.pack(
			{
				statusCode: 200,
				context: meta.context,
				container: meta.container,
			},
			{ statusCode: queryParam.statusCode, container: true },
		);

		return packed;
	}
}
