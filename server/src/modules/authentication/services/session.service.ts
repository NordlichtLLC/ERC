import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { RedisService, Type as RedisKeyType } from '../../../common/redis/redis.service.ts';
import { CryptoWrapperService } from '../../../common/cryptoWrapper/cryptoWrapper.service.ts';

import * as DTO from '../dto/session.dto.ts';
import * as SessionTypes from '../types/session.types.ts';
import { AccountsService } from '../../accounts/services/account.service.ts';
import { validation } from '../../../utils/validation.ts';

@Injectable()
export class SessionsService {
	constructor(
		private readonly redisService: RedisService,
		private readonly cryptoWrapper: CryptoWrapperService,
		private readonly accountService: AccountsService,
	) {}

	async create(
		dto: SessionTypes.SessionCreateServiceParamsDto,
	): Promise<SessionTypes.SessionCreateServiceMetaDto> {
		let accountId: number;

		if (dto.by === 'id') {
			const foundAccount = (await this.accountService.check({ accountId: dto.accountId }))
				.result;
			if (!foundAccount) throw new HttpException('Account undefined', HttpStatus.NOT_FOUND);

			accountId = dto.accountId;
		} else if (dto.by === 'email') {
			const foundAccount = await this.accountService.getOne({
				by: 'email',
				subjectByInfo: dto.accountEmail,
			});
			if (!foundAccount) throw new HttpException('Account undefined', HttpStatus.NOT_FOUND);

			accountId = foundAccount.container.id;
		} else {
			throw new HttpException(
				'This session creation type is not handled',
				HttpStatus.INTERNAL_SERVER_ERROR,
			);
		}

		const compareResult = (
			await this.accountService.passwordCompare({ accountId, password: dto.password })
		).result;
		if (!compareResult)
			throw new HttpException('Password is incorrect', HttpStatus.UNAUTHORIZED);

		const sessionKey = this.cryptoWrapper.getToken();
		const hashedSessionKey = this.cryptoWrapper.getHashedToken(sessionKey);

		let uuid;
		let sessionConflict;

		do {
			uuid = this.cryptoWrapper.getUUID();
			sessionConflict = await this.redisService
				.getClient()
				.get(`${RedisKeyType.SESSION}:${accountId}:${uuid}`);
		} while (sessionConflict !== null);

		const loadData: DTO.SessionRedisDataDto = {
			sessionKey: hashedSessionKey,
			userId: accountId,
		};

		const readyId = `${RedisKeyType.SESSION}:${accountId}:${uuid}`;
		const jsonLoadData = JSON.stringify(loadData);
		const daysTTL = 30;

		await this.redisService
			.getClient()
			.set(readyId, jsonLoadData, 'EX', 60 * 60 * 24 * daysTTL);

		return {
			context: `New auth session has been created for user with ID ${accountId}`,
			container: { originSessionKey: sessionKey, sessionId: readyId },
		};
	}

	async compare(
		dto: SessionTypes.SessionCompareServiceParamsDto,
	): Promise<SessionTypes.SessionCompareServiceMetaDto> {
		const foundSession = await this.redisService.getClient().get(dto.sessionId);
		if (!foundSession)
			throw new HttpException('Authentication session undefined', HttpStatus.NOT_FOUND);

		const parsedFoundSession: unknown = JSON.parse(foundSession);

		const resultValidation = await validation(DTO.SessionRedisDataDto, parsedFoundSession);
		if (!resultValidation.passed)
			throw new HttpException('Invalid session data', HttpStatus.INTERNAL_SERVER_ERROR);

		const result = this.cryptoWrapper.compareToken(
			resultValidation.instance.sessionKey,
			dto.sessionKey,
		);

		return { context: `Auth session has been compared with result: ${result}`, result };
	}

	async delete(
		dto: SessionTypes.SessionDeleteServiceParamsDto,
	): Promise<SessionTypes.SessionDeleteServiceMetaDto> {
		const foundRecord = await this.redisService.getClient().get(dto.sessionId);
		if (!foundRecord) throw new HttpException('Auth session undefined', HttpStatus.NOT_FOUND);

		const result = await this.redisService.getClient().del(dto.sessionId);

		if (result === 0) {
			throw new HttpException(
				'Failed to delete authentication session',
				HttpStatus.INTERNAL_SERVER_ERROR,
			);
		}

		return { context: `Auth session ${dto.sessionId} has been deleted` };
	}

	async getUser(
		dto: SessionTypes.SessionGetUserServiceParamsDto,
	): Promise<SessionTypes.SessionGetUserServiceMetaDto> {
		const foundRecord = await this.redisService.getClient().get(dto.sessionId);
		if (!foundRecord) throw new HttpException('Auth session undefined', HttpStatus.NOT_FOUND);

		const parsedRecord: unknown = JSON.parse(foundRecord);
		const validateResult = await validation(DTO.SessionRedisDataDto, parsedRecord);

		if (!validateResult.passed)
			throw new HttpException(
				'Auth session data is incorrect',
				HttpStatus.INTERNAL_SERVER_ERROR,
			);

		return {
			context: `Authentication session user ID ${validateResult.instance.userId} received`,
			userId: validateResult.instance.userId,
		};
	}
}
