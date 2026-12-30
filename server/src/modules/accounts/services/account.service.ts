import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { AccountsRepository } from '../repositories/account.repository.ts';
import * as AccountTypes from '../types/account.types.ts';
import * as DTO from '../dto/account.dto.ts';
import { RedisService, Type as RedisKeyType } from '../../../common/redis/redis.service.ts';
import { validation } from '../../../utils/validation.ts';
import { Account } from '../models/account.model.ts';
import { MailService } from '../../../common/mail/mail.service.ts';
import { linkGenerator } from '../../../utils/linkGenerator.ts';
import { CryptoWrapperService } from '../../../common/cryptoWrapper/cryptoWrapper.service.ts';

@Injectable()
export class AccountsService {
	constructor(
		private readonly AccountsRepository: AccountsRepository,
		private readonly RedisService: RedisService,
		private readonly MailService: MailService,
		private readonly CryptoWrapper: CryptoWrapperService,
	) {}

	async register(
		dto: AccountTypes.AccountRegisterServiceParamsDto,
	): Promise<AccountTypes.AccountRegisterServiceMetaDto> {
		if (!dto.emailConfirmToken && !dto.force)
			throw new HttpException(
				'Email confirmation token is required unless the force method is used',
				HttpStatus.INTERNAL_SERVER_ERROR,
			);

		const foundConfirmation = await this.RedisService.getClient().get(dto.emailConfirmId);
		if (!foundConfirmation)
			throw new HttpException(
				'Email confirmation undefined or expired',
				HttpStatus.BAD_REQUEST,
			);

		const parsedFoundConfirmation: unknown = JSON.parse(foundConfirmation);

		const validationData = await validation(
			DTO.EmailConfirmationRedisDto,
			parsedFoundConfirmation,
		);
		if (!validationData.passed)
			throw new HttpException('Invalid confirmation data', HttpStatus.INTERNAL_SERVER_ERROR);
		const instance = validationData.instance;

		if (!dto.force) {
			const result = this.CryptoWrapper.compareToken(instance.token, dto.emailConfirmToken);
			if (!result) throw new HttpException('Invalid token', HttpStatus.UNAUTHORIZED);
		}

		const accountConflict = await this.AccountsRepository.getByEmail(
			instance.accountData.email,
		);
		if (accountConflict)
			throw new HttpException('Account with same email already exist', HttpStatus.CONFLICT);

		const keys = await this.RedisService.findByKeys(
			RedisKeyType.EMAIL_CONFIRM,
			instance.accountData.email,
		);
		const results = await Promise.all(keys.map(key => this.RedisService.getClient().del(key)));

		if (results.some(result => result === 0)) {
			throw new HttpException(
				'Failed to remove other Redis entries during registration',
				HttpStatus.INTERNAL_SERVER_ERROR,
			);
		}

		const newAccount = await this.AccountsRepository.create(instance.accountData);

		return {
			context: `New account has been registered with ID ${newAccount.id}`,
			container: newAccount,
		};
	}

	async registerEmailConfirm(
		dto: AccountTypes.AccountNewConfirmServiceParamsDto,
	): Promise<AccountTypes.AccountNewConfirmServiceMetaDto> {
		let confirmationConflict: string | null;
		let newId: string;

		const accountConflict = await this.AccountsRepository.getByEmail(dto.accountData.email);
		if (accountConflict)
			throw new HttpException('Account with same email already exist', HttpStatus.CONFLICT);

		const hashedPassword = await this.CryptoWrapper.getBcryptHash(dto.accountData.password, 12);

		do {
			newId = this.CryptoWrapper.getUUID();
			confirmationConflict = await this.RedisService.getClient().get(
				`${RedisKeyType.EMAIL_CONFIRM.valueOf()}:${dto.accountData.email}:${newId}`,
			);
		} while (confirmationConflict !== null);

		const token = this.CryptoWrapper.getToken();
		const hashedToken = this.CryptoWrapper.getHashedToken(token);

		const readyId = `${RedisKeyType.EMAIL_CONFIRM.valueOf()}:${dto.accountData.email}:${newId}`;

		const loadData: DTO.EmailConfirmationRedisDto = {
			id: readyId,
			token: hashedToken,
			accountData: {
				...dto.accountData,
				password: hashedPassword,
			},
		};
		const jsonLoadData = JSON.stringify(loadData);
		const minutesTTL = 30;

		await this.RedisService.getClient().set(readyId, jsonLoadData, 'EX', minutesTTL * 60);

		const link = linkGenerator('client', `email-confirm/${readyId}/${token}`);

		await this.MailService.sendMail(
			dto.accountData.email,
			'Email confirm',
			`Click this link to confirm the email: ${link}`,
		);

		return { context: `New email confirm has been created with id ${readyId}` };
	}

	async getOne(
		dto: AccountTypes.AccountGetOneServiceParamsDto,
	): Promise<AccountTypes.AccountGetOneServiceMetaDto> {
		let foundAccount: Account | null;

		switch (dto.by) {
			case 'id':
				foundAccount = await this.AccountsRepository.getByPk(dto.subjectByInfo);
				break;
			case 'email':
				foundAccount = await this.AccountsRepository.getByEmail(dto.subjectByInfo);
				break;
			default: {
				throw new HttpException(
					`Unhandled method in service`,
					HttpStatus.INTERNAL_SERVER_ERROR,
				);
			}
		}

		if (!foundAccount) throw new HttpException('Account undefined', HttpStatus.NOT_FOUND);

		return {
			context: `Account ${foundAccount.id} has been retrieved by user with id ${dto.executorId ?? 'SERVICE'}`,
			container: {
				id: foundAccount.id,
				email: foundAccount.email,
				name: foundAccount.name,
				birthDate: foundAccount.birthDate,
				type: foundAccount.type,

				...(dto.hiddenInfo?.password && {
					password: foundAccount.password,
				}),

				...(dto.hiddenInfo?.isBlocked && {
					isBlocked: foundAccount.isBlocked,
				}),
			},
		};
	}

	async delete(
		dto: AccountTypes.AccountDeleteServiceParamsDto,
	): Promise<AccountTypes.AccountDeleteServiceMetaDto> {
		const foundAccount = await this.AccountsRepository.getByPk(dto.accountId);
		if (!foundAccount) throw new HttpException('Account undefined', HttpStatus.NOT_FOUND);

		await this.AccountsRepository.deleteByInstance(foundAccount);

		return {
			context: `Account ${dto.accountId} has been deleted by user with id ${dto.executorId}`,
		};
	}

	async setBlockStatus(
		dto: AccountTypes.AccountSetBlockServiceParamsDto,
	): Promise<AccountTypes.AccountSetBlockServiceMetaDto> {
		const foundAccount = await this.AccountsRepository.getByPk(dto.accountId);
		if (!foundAccount) throw new HttpException('Account undefined', HttpStatus.NOT_FOUND);

		await this.AccountsRepository.updateByInstance(foundAccount, {
			isBlocked: dto.blockStatus,
		});

		return {
			context: `Account ${dto.accountId} has been ${dto.blockStatus ? 'blocked' : 'unblocked'} by user with id ${dto.executorId}${dto.reason ? `. Reason: ${dto.reason}` : ''}`,
		};
	}

	async newChangePassword(
		dto: AccountTypes.AccountNewChangePasswordServiceParamsDto,
	): Promise<AccountTypes.AccountNewChangePasswordServiceMetaDto> {
		let changingConflict: string | null;
		let newId: string;

		const foundAccount = await this.AccountsRepository.getByPk(dto.accountId);
		if (!foundAccount) throw new HttpException('Account undefined', HttpStatus.NOT_FOUND);

		do {
			newId = this.CryptoWrapper.getUUID();
			changingConflict = await this.RedisService.getClient().get(
				`${RedisKeyType.PASSWORD_CHANGING.valueOf()}:${dto.accountId}:${newId}`,
			);
		} while (changingConflict !== null);

		const token = this.CryptoWrapper.getToken();
		const hashedToken = this.CryptoWrapper.getHashedToken(token);

		const readyId = `${RedisKeyType.PASSWORD_CHANGING.valueOf()}:${dto.accountId}:${newId}`;

		const loadData: DTO.PasswordChangingRedisDto = {
			id: readyId,
			token: hashedToken,
			accountId: dto.accountId,
		};
		const jsonLoadData = JSON.stringify(loadData);
		const minutesTTL = 30;

		await this.RedisService.getClient().set(readyId, jsonLoadData, 'EX', minutesTTL * 60);

		const link = linkGenerator('client', `password-change/${readyId}/${token}`);

		await this.MailService.sendMail(
			foundAccount.email,
			'Password change',
			`Click this link to change the password: ${link}`,
		);

		return { context: `New password change has been created with id ${readyId}` };
	}

	async setPassword(
		dto: AccountTypes.AccountSetPasswordServiceParamsDto,
	): Promise<AccountTypes.AccountSetPasswordServiceMetaDto> {
		let foundAccount: null | Account = null;

		if (dto.force) {
			foundAccount = await this.AccountsRepository.getByPk(dto.accountId);
			if (!foundAccount) throw new HttpException('Account undefined', HttpStatus.NOT_FOUND);
		} else {
			const foundChangingPassword = await this.RedisService.getClient().get(
				dto.changingPasswordId,
			);
			if (!foundChangingPassword)
				throw new HttpException(
					'Changing password session undefined',
					HttpStatus.NOT_FOUND,
				);
			const parsedFoundChangingPassword: unknown = JSON.parse(foundChangingPassword);

			const resultValidation = await validation(
				DTO.PasswordChangingRedisDto,
				parsedFoundChangingPassword,
			);
			if (!resultValidation.passed)
				throw new HttpException(
					'Invalid changing password data',
					HttpStatus.INTERNAL_SERVER_ERROR,
				);

			foundAccount = await this.AccountsRepository.getByPk(
				resultValidation.instance.accountId,
			);
			if (!foundAccount) throw new HttpException('Account undefined', HttpStatus.NOT_FOUND);

			const resultPasswordCompare = this.CryptoWrapper.compareToken(
				resultValidation.instance.token,
				dto.changingPasswordToken,
			);

			if (!resultPasswordCompare)
				throw new HttpException('Invalid token', HttpStatus.UNAUTHORIZED);

			const keys = await this.RedisService.findByKeys(
				RedisKeyType.PASSWORD_CHANGING,
				resultValidation.instance.accountId,
			);
			const results = await Promise.all(
				keys.map(key => this.RedisService.getClient().del(key)),
			);

			if (results.some(result => result === 0)) {
				throw new HttpException(
					'Failed to remove other Redis entries during registration',
					HttpStatus.INTERNAL_SERVER_ERROR,
				);
			}
		}

		const hashedPassword = await this.CryptoWrapper.getBcryptHash(dto.newPassword, 12);

		await this.AccountsRepository.updateByInstance(foundAccount, { password: hashedPassword });

		return { context: `Account with id ${foundAccount.id} has changed its password` };
	}

	async changeEmail(
		dto: AccountTypes.AccountChangeEmailServiceParamsDto,
	): Promise<AccountTypes.AccountChangeEmailServiceMetaDto> {
		let confirmationConflict: string | null;
		let newId: string;

		const accountConflict = await this.AccountsRepository.getByEmail(dto.newEmail);
		if (accountConflict)
			throw new HttpException('Account with same email already exist', HttpStatus.CONFLICT);

		const foundAccount = await this.AccountsRepository.getByPk(dto.accountId);
		if (!foundAccount) throw new HttpException('Account undefined', HttpStatus.NOT_FOUND);

		do {
			newId = this.CryptoWrapper.getUUID();
			confirmationConflict = await this.RedisService.getClient().get(
				`${RedisKeyType.EMAIL_CHANGING.valueOf()}:${dto.accountId}:${newId}`,
			);
		} while (confirmationConflict !== null);

		const token = this.CryptoWrapper.getToken();
		const hashedToken = this.CryptoWrapper.getHashedToken(token);

		const readyId = `${RedisKeyType.EMAIL_CHANGING.valueOf()}:${dto.accountId}:${newId}`;

		const loadData: DTO.EmailChangingRedisDto = {
			id: readyId,
			token: hashedToken,
			accountData: {
				id: dto.accountId,
				newEmail: dto.newEmail,
			},
		};
		const jsonLoadData = JSON.stringify(loadData);
		const minutesTTL = 30;

		await this.RedisService.getClient().set(readyId, jsonLoadData, 'EX', minutesTTL * 60);

		const link = linkGenerator('client', `email-change/${readyId}/${token}`);

		await this.MailService.sendMail(
			dto.newEmail,
			'Email change',
			`Click this link to change the email: ${link}`,
		);

		return { context: `Change email session has been created with id ${readyId}` };
	}

	async confirmEmailChanging(
		dto: AccountTypes.AccountConfirmEmailChangeServiceParamsDto,
	): Promise<AccountTypes.AccountConfirmEmailChangeServiceMetaDto> {
		if (!dto.emailChangeToken && !dto.force)
			throw new HttpException(
				'Email change token is required unless the force method is used',
				HttpStatus.INTERNAL_SERVER_ERROR,
			);

		const foundChanging = await this.RedisService.getClient().get(dto.emailChangeId);
		if (!foundChanging)
			throw new HttpException('Email change undefined or expired', HttpStatus.BAD_REQUEST);

		const parsedFoundChanging: unknown = JSON.parse(foundChanging);

		const validationData = await validation(DTO.EmailChangingRedisDto, parsedFoundChanging);
		if (!validationData.passed)
			throw new HttpException('Invalid changing data', HttpStatus.INTERNAL_SERVER_ERROR);
		const instance = validationData.instance;

		const accountConflict = await this.AccountsRepository.getByEmail(
			instance.accountData.newEmail,
		);
		if (accountConflict)
			throw new HttpException('Account with same email already exist', HttpStatus.CONFLICT);

		if (!dto.force) {
			const result = this.CryptoWrapper.compareToken(instance.token, dto.emailChangeToken);
			if (!result) throw new HttpException('Invalid token', HttpStatus.UNAUTHORIZED);
		}

		const foundAccount = await this.AccountsRepository.getByPk(instance.accountData.id);
		if (!foundAccount) throw new HttpException('Account undefined', HttpStatus.NOT_FOUND);

		const keys = await this.RedisService.findByKeys(
			RedisKeyType.EMAIL_CHANGING,
			instance.accountData.id,
		);
		const results = await Promise.all(keys.map(key => this.RedisService.getClient().del(key)));

		if (results.some(result => result === 0)) {
			throw new HttpException(
				'Failed to remove other Redis entries during registration',
				HttpStatus.INTERNAL_SERVER_ERROR,
			);
		}

		await this.AccountsRepository.updateByInstance(foundAccount, {
			email: instance.accountData.newEmail,
		});

		return { context: `Account with ID ${foundAccount.id} has changed its email` };
	}

	async setInfo(
		dto: AccountTypes.AccountSetInfoServiceParamsDto,
	): Promise<AccountTypes.AccountSetInfoServiceMetaDto> {
		const foundAccount = await this.AccountsRepository.getByPk(dto.accountId);
		if (!foundAccount) throw new HttpException('Account undefined', HttpStatus.NOT_FOUND);

		await this.AccountsRepository.updateByInstance(foundAccount, {
			name: dto.name,
			birthDate: dto.birthDate,
			type: dto.accountType,
		});

		return { context: `Account with ID ${foundAccount.id} has changed its info` };
	}

	async check(
		dto: AccountTypes.AccountCheckServiceParamsDto,
	): Promise<AccountTypes.AccountCheckServiceMetaDto> {
		const foundAccount = await this.AccountsRepository.getByPk(dto.accountId);

		return {
			context: `Account with ID ${dto.accountId} was checked`,
			result: Boolean(foundAccount),
		};
	}

	async passwordCompare(
		dto: AccountTypes.AccountPasswordCompareParamsDto,
	): Promise<AccountTypes.AccountPasswordCompareMetaDto> {
		const foundAccount = await this.AccountsRepository.getByPk(dto.accountId);
		if (!foundAccount) throw new HttpException('Account undefined', HttpStatus.NOT_FOUND);

		const compareResult = await this.CryptoWrapper.compareBcryptHash(
			foundAccount.password,
			dto.password,
		);

		return {
			context: `Compared password for account with ID ${dto.accountId}`,
			result: compareResult,
		};
	}
}
