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
		const foundAccount = (await this.accountService.check(dto)).result;
		if (!foundAccount) throw new HttpException('Account undefined', HttpStatus.NOT_FOUND);

		const sessionKey = this.cryptoWrapper.getToken();
		const hashedSessionKey = this.cryptoWrapper.getHashedToken(sessionKey);

		let uuid;
		let sessionConflict;

		do {
			uuid = this.cryptoWrapper.getUUID();
			sessionConflict = await this.redisService
				.getClient()
				.get(`${RedisKeyType.SESSION}:${dto.accountId}:${uuid}`);
		} while (sessionConflict !== null);

		const loadData: DTO.SessionRedisDataDto = {
			sessionKey: hashedSessionKey,
			userId: dto.accountId,
		};

		const readyId = `${RedisKeyType.SESSION}:${dto.accountId}:${uuid}`;
		const jsonLoadData = JSON.stringify(loadData);
		const daysTTL = 30;

		await this.redisService
			.getClient()
			.set(readyId, jsonLoadData, 'EX', 60 * 60 * 24 * daysTTL);

		return {
			context: `New auth session has been created for user with ID ${dto.accountId}`,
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

	async disconnect(
		dto: SessionTypes.SessionDisconnectServiceParamsDto,
	): Promise<SessionTypes.SessionDisconnectServiceMetaDto> {
		const result = await this.redisService.getClient().del(dto.sessionId);

		if (result === 0) {
			throw new HttpException(
				'Failed to delete authentication session',
				HttpStatus.INTERNAL_SERVER_ERROR,
			);
		}

		return { context: `Auth session ${dto.sessionId} has been delete` };
	}
}
