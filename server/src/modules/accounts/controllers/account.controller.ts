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
	Delete,
	Patch,
	Put,
} from '@nestjs/common';
import { AccountsService } from '../services/account.service.ts';
import * as DTO from '../dto/account.dto.ts';
import * as AccountTypes from '../types/account.types.ts';
import type { Request } from 'express';
import { ReturnDataFactory } from '../../../utils/returnDataFactory.ts';

// Сделать unit тесты сервисов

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
	async newEmailConfirm(
		@Body() dto: DTO.AccountNewEmailConfirmDto,
	): Promise<AccountTypes.AccountNewEmailConfirmControllerResponseDto> {
		const meta = await this.AccountsService.registerEmailConfirm({
			accountData: dto.accountData,
		});

		const packed = ReturnDataFactory.pack(
			{
				statusCode: 201,
				context: meta.context,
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
		if (!executerId || typeof executerId !== 'number')
			throw new HttpException('Need executerId', HttpStatus.BAD_REQUEST);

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

	@Delete(':subjectId')
	async delete(
		@Param() dtoParam: DTO.AccountDeleteControllerParamDto,
		@Body() dto: DTO.AccountDeleteControllerDto,
	): Promise<AccountTypes.AccountDeleteControllerResponseDto> {
		const meta = await this.AccountsService.delete({
			accountId: dtoParam.subjectId,
			executerId: dto.executerId,
		});

		const packed = ReturnDataFactory.pack(
			{
				statusCode: 200,
				context: meta.context,
			},
			{ statusCode: dto.statusCode },
		);

		return packed;
	}

	@Patch(':subjectId/block')
	async block(
		@Param() dtoParam: DTO.AccountBlockControllerParamDto,
		@Body() dto: DTO.AccountBlockControllerDto,
	): Promise<AccountTypes.AccountBlockControllerResponseDto> {
		const meta = await this.AccountsService.setBlockStatus({
			accountId: dtoParam.subjectId,
			executerId: dto.executerId,
			blockStatus: true,

			...(dto.reason && { reason: dto.reason }),
		});

		const packed = ReturnDataFactory.pack(
			{
				statusCode: 200,
				context: meta.context,
			},
			{ statusCode: dto.statusCode },
		);

		return packed;
	}

	@Patch(':subjectId/unblock')
	async unBlock(
		@Param() dtoParam: DTO.AccountUnBlockControllerParamDto,
		@Body() dto: DTO.AccountUnBlockControllerDto,
	): Promise<AccountTypes.AccountUnBlockControllerResponseDto> {
		const meta = await this.AccountsService.setBlockStatus({
			accountId: dtoParam.subjectId,
			executerId: dto.executerId,
			blockStatus: false,

			...(dto.reason && { reason: dto.reason }),
		});

		const packed = ReturnDataFactory.pack(
			{
				statusCode: 200,
				context: meta.context,
			},
			{ statusCode: dto.statusCode },
		);

		return packed;
	}

	@Post('changePasswordSession')
	async newChangePasswordSession(
		@Body() dto: DTO.AccountNewPasswordControllerDto,
	): Promise<AccountTypes.AccountNewPasswordControllerResponseDto> {
		const meta = await this.AccountsService.newChangePassword({ accountId: dto.accountId });

		const packed = ReturnDataFactory.pack(
			{
				statusCode: 200,
				context: meta.context,
			},
			{ statusCode: dto.statusCode },
		);

		return packed;
	}

	@Patch('changePasswordSession/confirm')
	async changePasswordSessionConfirm(
		@Body() dto: DTO.AccountSetNewPasswordControllerDto,
	): Promise<AccountTypes.AccountSetNewPasswordControllerResponseDto> {
		const { newPassword, changingPasswordId, changingPasswordToken } = dto;

		const meta = await this.AccountsService.setPassword({
			newPassword,
			changingPasswordId,
			changingPasswordToken,
		});

		const packed = ReturnDataFactory.pack(
			{
				statusCode: 200,
				context: meta.context,
			},
			{ statusCode: dto.statusCode },
		);

		return packed;
	}

	@Patch('setPassword')
	async changePassword(
		@Body() dto: DTO.AccountChangePasswordControllerDto,
	): Promise<AccountTypes.AccountChangePasswordControllerResponseDto> {
		const { newPassword, accountId } = dto;

		const meta = await this.AccountsService.setPassword({
			force: true,
			newPassword,
			accountId,
		});

		const packed = ReturnDataFactory.pack(
			{
				statusCode: 200,
				context: meta.context,
			},
			{ statusCode: dto.statusCode },
		);

		return packed;
	}

	@Post('changeEmailSession')
	async newChangeEmailSession(
		@Body() dto: DTO.AccountNewEmailControllerDto,
	): Promise<AccountTypes.AccountNewEmailControllerResponseDto> {
		const { newEmail, accountId } = dto;

		const meta = await this.AccountsService.changeEmail({ accountId, newEmail });

		const packed = ReturnDataFactory.pack(
			{
				statusCode: 200,
				context: meta.context,
			},
			{ statusCode: dto.statusCode },
		);

		return packed;
	}

	@Patch('changeEmailSession/confirm')
	async changeEmailSessionConfirm(
		@Body() dto: DTO.AccountSetNewEmailControllerDto,
	): Promise<AccountTypes.AccountSetNewEmailControllerResponseDto> {
		const { emailChangeId, emailChangeToken } = dto;

		const meta = await this.AccountsService.confirmEmailChanging({
			emailChangeId,
			emailChangeToken,
		});

		const packed = ReturnDataFactory.pack(
			{
				statusCode: 200,
				context: meta.context,
			},
			{ statusCode: dto.statusCode },
		);

		return packed;
	}

	@Put('info')
	async updateInfo(
		@Body() dto: DTO.AccountSetInfoControllerDto,
	): Promise<AccountTypes.AccountSetInfoControllerResponseDto> {
		const { accountId, accountType, birthDate, name } = dto;

		const meta = await this.AccountsService.setInfo({
			accountId,
			accountType,
			birthDate,
			name,
		});

		const packed = ReturnDataFactory.pack(
			{
				statusCode: 200,
				context: meta.context,
			},
			{ statusCode: dto.statusCode },
		);

		return packed;
	}
}
