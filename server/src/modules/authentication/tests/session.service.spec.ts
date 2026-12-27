import { describe, beforeEach, afterEach, jest, expect, it } from '@jest/globals';
import { SessionsService } from '../services/session.service.ts';
import { Test } from '@nestjs/testing';
import { mock } from 'jest-mock-extended';
import { AccountsService } from '../../accounts/services/account.service.ts';
import { CryptoWrapperService } from '../../../common/cryptoWrapper/cryptoWrapper.service.ts';
import { RedisService, Type as RedisKeyType } from '../../../common/redis/redis.service.ts';
import { TestUtils } from '../../../utils/testUtils.ts';
import { HttpException, HttpStatus } from '@nestjs/common';

import type { Redis } from 'ioredis';
import type { TestingModule } from '@nestjs/testing';
import type * as SessionTypes from '../types/session.types.ts';
import type * as DTO from '../dto/session.dto.ts';

const mockAccountsService = jest.mocked(mock<AccountsService>());
const mockRedisClient = jest.mocked(mock<Redis>());
const mockCryptoWrapper = jest.mocked(mock<CryptoWrapperService>());

const mockRedisService = jest.mocked(
	mock<RedisService>({
		getClient: () => mockRedisClient,
	}),
);

describe('AccountsService', () => {
	let service: SessionsService;
	let module: TestingModule;

	beforeEach(async () => {
		module = await Test.createTestingModule({
			providers: [
				SessionsService,
				{
					provide: AccountsService,
					useValue: mockAccountsService,
				},
				{
					provide: CryptoWrapperService,
					useValue: mockCryptoWrapper,
				},
				{
					provide: RedisService,
					useValue: mockRedisService,
				},
			],
		}).compile();

		service = module.get<SessionsService>(SessionsService);
	});

	afterEach(async () => {
		jest.clearAllMocks();
		await module.close();
	});

	describe('create', () => {
		const dto: SessionTypes.SessionCreateServiceParamsDto = TestUtils.DTOFactory({
			accountId: 1,
		});

		const key = 'Test Key';
		const hashedKey = 'Test Hashed Key';

		const uuid = TestUtils.UUIDFactory([
			'1-uuid-uuid-uuid-uuid',
			'2-uuid-uuid-uuid-uuid',
			'3-uuid-uuid-uuid-uuid',
		]);

		const loadData: DTO.SessionRedisDataDto = {
			sessionKey: hashedKey,
			userId: dto.accountId,
		};

		const jsonLoadData = JSON.stringify(loadData);
		const daysTTL = 30;

		it('should return basic return and session origin info', async () => {
			const dto: SessionTypes.SessionCreateServiceParamsDto = TestUtils.DTOFactory({
				accountId: 1,
			});

			const readyId = `${RedisKeyType.SESSION}:${dto.accountId}:${uuid[2]}`;

			mockAccountsService.check.mockResolvedValueOnce({ context: 'test', result: true });

			mockCryptoWrapper.getToken.mockReturnValueOnce(key);
			mockCryptoWrapper.getHashedToken.mockReturnValueOnce(hashedKey);

			mockCryptoWrapper.getUUID
				.mockReturnValueOnce(uuid[0]!)
				.mockReturnValueOnce(uuid[1]!)
				.mockReturnValueOnce(uuid[2]!);

			mockRedisClient.get
				.mockResolvedValueOnce('occupied')
				.mockResolvedValueOnce('occupied')
				.mockResolvedValueOnce(null);

			const result = await service.create(dto);

			expect(mockAccountsService.check).toHaveBeenCalledWith(dto);

			expect(mockCryptoWrapper.getToken).toHaveBeenCalled();
			expect(mockCryptoWrapper.getHashedToken).toHaveBeenCalledWith(key);

			expect(mockRedisClient.get).toHaveBeenCalledTimes(uuid.length);
			expect(mockRedisClient.get).toHaveBeenLastCalledWith(readyId);

			expect(mockRedisClient.set as jest.Mock).toHaveBeenCalledWith(
				readyId,
				jsonLoadData,
				'EX',
				60 * 60 * 24 * daysTTL,
			);

			expect(result).toEqual({
				context: `New auth session has been created for user with ID ${dto.accountId}`,
				container: {
					originSessionKey: key,
					sessionId: readyId,
				},
			});
		});

		it('should return not found exception: Account undefined', async () => {
			const dto: SessionTypes.SessionCreateServiceParamsDto = TestUtils.DTOFactory({
				accountId: 1,
			});

			mockAccountsService.check.mockResolvedValueOnce({ context: 'test', result: false });

			await expect(service.create(dto)).rejects.toThrow(
				new HttpException('Account undefined', HttpStatus.NOT_FOUND),
			);

			expect(mockAccountsService.check).toHaveBeenCalledWith(dto);

			expect(mockCryptoWrapper.getToken).not.toHaveBeenCalled();
			expect(mockCryptoWrapper.getHashedToken).not.toHaveBeenCalled();
			expect(mockRedisClient.get).not.toHaveBeenCalled();
			expect(mockRedisClient.set).not.toHaveBeenCalled();
		});
	});

	describe('compare', () => {
		const optionalFiledsCases = TestUtils.getAllOptionsCases({
			compareResult: [true, false],
		});

		const dto: SessionTypes.SessionCompareServiceParamsDto = TestUtils.DTOFactory({
			sessionId: 'Test session id',
			sessionKey: 'Test session key',
		});

		const hashedSessionKey = 'Test hashed session key';

		const redisSessionData: DTO.SessionRedisDataDto = {
			sessionKey: hashedSessionKey,
			userId: 1,
		};
		const jsonRedisSessionData = JSON.stringify(redisSessionData);

		it.each(optionalFiledsCases)(
			'should return basic return and compare result',
			async optionalFiledsCase => {
				mockRedisClient.get.mockResolvedValueOnce(jsonRedisSessionData);

				mockCryptoWrapper.compareToken.mockReturnValueOnce(
					optionalFiledsCase.compareResult ?? false,
				);

				const result = await service.compare(dto);

				expect(mockRedisClient.get).toHaveBeenCalledWith(dto.sessionId);
				expect(mockCryptoWrapper.compareToken).toHaveBeenCalledWith(
					redisSessionData.sessionKey,
					dto.sessionKey,
				);

				expect(result).toEqual({
					context: `Auth session has been compared with result: ${optionalFiledsCase.compareResult}`,
					result: optionalFiledsCase.compareResult,
				});
			},
		);

		it('should return not found exception: Authentication session undefined', async () => {
			mockRedisClient.get.mockResolvedValueOnce(null);

			await expect(service.compare(dto)).rejects.toThrow(
				new HttpException('Authentication session undefined', HttpStatus.NOT_FOUND),
			);

			expect(mockRedisClient.get).toHaveBeenCalledWith(dto.sessionId);
			expect(mockCryptoWrapper.compareToken).not.toHaveBeenCalled();
		});
	});

	describe('disconnect', () => {
		const dto: SessionTypes.SessionDisconnectServiceParamsDto = TestUtils.DTOFactory({
			sessionId: 'Test session id',
		});

		it('should return basic return and compare result', async () => {
			mockRedisClient.del.mockResolvedValueOnce(1);

			const result = await service.disconnect(dto);

			expect(mockRedisClient.del).toHaveBeenCalledTimes(1);

			expect(result).toEqual({
				context: `Auth session ${dto.sessionId} has been delete`,
			});
		});
	});
});
