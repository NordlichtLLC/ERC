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
		const key = 'Test Key';
		const hashedKey = 'Test Hashed Key';
		const accountId = 1;
		const accountEmail = 'test@example.com';
		const password = 'Test password';

		const uuid = TestUtils.UUIDFactory([
			'1-uuid-uuid-uuid-uuid',
			'2-uuid-uuid-uuid-uuid',
			'3-uuid-uuid-uuid-uuid',
		]);

		const loadData: DTO.SessionRedisDataDto = {
			sessionKey: hashedKey,
			userId: accountId,
		};

		const jsonLoadData = JSON.stringify(loadData);
		const daysTTL = 30;

		const optionalFieldsCases = TestUtils.getAllOptionsCases({
			testDataVariant: [
				{ by: 'id', accountId },
				{ by: 'email', accountEmail },
			],
		});

		const idDto: SessionTypes.SessionCreateServiceParamsDto = TestUtils.DTOFactory({
			password,
			by: 'id',
			accountId,
		});

		const emailDto: SessionTypes.SessionCreateServiceParamsDto = TestUtils.DTOFactory({
			password,
			by: 'email',
			accountEmail,
		});

		it.each(optionalFieldsCases)(
			'should return basic return and session origin info',
			async optionalFieldsCase => {
				if (optionalFieldsCase.testDataVariant.by === 'id') {
					mockAccountsService.check.mockResolvedValueOnce({ context: '', result: true });
				} else if (optionalFieldsCase.testDataVariant.by === 'email') {
					const foundAccount = TestUtils.accountTests.dataFactory({
						id: accountId,
						email: accountEmail,
					});
					const foundAccountMocked = foundAccount.toMock();

					mockAccountsService.getOne.mockResolvedValueOnce({
						context: '',
						container: foundAccountMocked,
					});
				} else {
					throw new HttpException(
						'This test session creation type is not handled',
						HttpStatus.INTERNAL_SERVER_ERROR,
					);
				}

				mockAccountsService.passwordCompare.mockResolvedValueOnce({
					context: '',
					result: true,
				});

				const readyId = `${RedisKeyType.SESSION}:${accountId}:${uuid[2]}`;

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

				let result: SessionTypes.SessionCreateServiceMetaDto;

				if (optionalFieldsCase.testDataVariant.by === 'id')
					result = await service.create(idDto);
				else if (optionalFieldsCase.testDataVariant.by === 'email')
					result = await service.create(emailDto);
				else
					throw new HttpException(
						'This test session creation type is not handled',
						HttpStatus.INTERNAL_SERVER_ERROR,
					);

				if (optionalFieldsCase.testDataVariant.by === 'id')
					expect(mockAccountsService.check).toHaveBeenCalledWith({
						accountId: idDto.accountId,
					});
				if (optionalFieldsCase.testDataVariant.by === 'email')
					expect(mockAccountsService.getOne).toHaveBeenCalledWith({
						by: 'email',
						subjectByInfo: accountEmail,
					});

				expect(mockAccountsService.passwordCompare).toHaveBeenCalledWith({
					password,
					accountId,
				});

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
					context: `New auth session has been created for user with ID ${accountId}`,
					container: {
						originSessionKey: key,
						sessionId: readyId,
					},
				});
			},
		);

		it.each(optionalFieldsCases)(
			'should return not found exception: Account undefined',
			async optionalFieldsCase => {
				if (optionalFieldsCase.testDataVariant.by === 'id') {
					mockAccountsService.check.mockResolvedValueOnce({ context: '', result: false });

					await expect(service.create(idDto)).rejects.toThrow(
						new HttpException('Account undefined', HttpStatus.NOT_FOUND),
					);

					expect(mockAccountsService.check).toHaveBeenCalledWith({
						accountId: idDto.accountId,
					});
				} else if (optionalFieldsCase.testDataVariant.by === 'email') {
					await expect(service.create(emailDto)).rejects.toThrow(
						new HttpException('Account undefined', HttpStatus.NOT_FOUND),
					);

					expect(mockAccountsService.getOne).toHaveBeenCalledWith({
						by: 'email',
						subjectByInfo: emailDto.accountEmail,
					});
				} else {
					throw new HttpException(
						'This test session creation type is not handled',
						HttpStatus.INTERNAL_SERVER_ERROR,
					);
				}

				expect(mockAccountsService.passwordCompare).not.toHaveBeenCalled();
				expect(mockCryptoWrapper.getToken).not.toHaveBeenCalled();
				expect(mockCryptoWrapper.getHashedToken).not.toHaveBeenCalled();
				expect(mockRedisClient.get).not.toHaveBeenCalled();
				expect(mockRedisClient.set).not.toHaveBeenCalled();
			},
		);

		it.each(optionalFieldsCases)(
			'should return unauthorized exception: Password is incorrect',
			async optionalFieldsCase => {
				mockAccountsService.passwordCompare.mockResolvedValueOnce({
					context: '',
					result: false,
				});

				if (optionalFieldsCase.testDataVariant.by === 'id') {
					mockAccountsService.check.mockResolvedValueOnce({ context: '', result: true });

					await expect(service.create(idDto)).rejects.toThrow(
						new HttpException('Password is incorrect', HttpStatus.UNAUTHORIZED),
					);

					expect(mockAccountsService.check).toHaveBeenCalledWith({
						accountId: idDto.accountId,
					});
					expect(mockAccountsService.passwordCompare).toHaveBeenCalledWith({
						accountId: idDto.accountId,
						password: idDto.password,
					});
				} else if (optionalFieldsCase.testDataVariant.by === 'email') {
					const foundAccount = TestUtils.accountTests.dataFactory({
						id: accountId,
						email: accountEmail,
					});
					const foundAccountMocked = foundAccount.toMock();

					mockAccountsService.getOne.mockResolvedValueOnce({
						context: '',
						container: foundAccountMocked,
					});

					await expect(service.create(emailDto)).rejects.toThrow(
						new HttpException('Password is incorrect', HttpStatus.UNAUTHORIZED),
					);

					expect(mockAccountsService.getOne).toHaveBeenCalledWith({
						by: 'email',
						subjectByInfo: emailDto.accountEmail,
					});
					expect(mockAccountsService.passwordCompare).toHaveBeenCalledWith({
						accountId,
						password: emailDto.password,
					});
				} else {
					throw new HttpException(
						'This test session creation type is not handled',
						HttpStatus.INTERNAL_SERVER_ERROR,
					);
				}

				expect(mockCryptoWrapper.getToken).not.toHaveBeenCalled();
				expect(mockCryptoWrapper.getHashedToken).not.toHaveBeenCalled();
				expect(mockRedisClient.get).not.toHaveBeenCalled();
				expect(mockRedisClient.set).not.toHaveBeenCalled();
			},
		);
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
		const dto: SessionTypes.SessionDeleteServiceParamsDto = TestUtils.DTOFactory({
			sessionId: 'Test session id',
		});

		const hashedSessionKey = 'Test hashed session key';

		const redisSessionData: DTO.SessionRedisDataDto = {
			sessionKey: hashedSessionKey,
			userId: 1,
		};
		const jsonRedisSessionData = JSON.stringify(redisSessionData);

		it('should return basic return', async () => {
			mockRedisClient.get.mockResolvedValueOnce(jsonRedisSessionData);
			mockRedisClient.del.mockResolvedValueOnce(1);

			const result = await service.delete(dto);

			expect(mockRedisClient.get).toHaveBeenCalledWith(dto.sessionId);
			expect(mockRedisClient.del).toHaveBeenCalledTimes(1);

			expect(result).toEqual({
				context: `Auth session ${dto.sessionId} has been deleted`,
			});
		});

		it('should return not found exception: Auth session undefined', async () => {
			mockRedisClient.get.mockResolvedValueOnce(null);

			await expect(service.delete(dto)).rejects.toThrow(
				new HttpException('Auth session undefined', HttpStatus.NOT_FOUND),
			);

			expect(mockRedisClient.get).toHaveBeenCalledWith(dto.sessionId);
			expect(mockRedisClient.del).not.toHaveBeenCalled();
		});
	});

	describe('getUser', () => {
		const dto: SessionTypes.SessionDeleteServiceParamsDto = TestUtils.DTOFactory({
			sessionId: 'Test session id',
		});

		const hashedSessionKey = 'Test hashed session key';

		const redisSessionData: DTO.SessionRedisDataDto = {
			sessionKey: hashedSessionKey,
			userId: 1,
		};
		const jsonRedisSessionData = JSON.stringify(redisSessionData);

		it('should return basic return', async () => {
			mockRedisClient.get.mockResolvedValueOnce(jsonRedisSessionData);

			const result = await service.getUser(dto);

			expect(mockRedisClient.get).toHaveBeenCalledWith(dto.sessionId);

			expect(result).toEqual({
				context: `Authentication session user ID ${redisSessionData.userId} received`,
				userId: redisSessionData.userId,
			});
		});

		it('should return not found exception: Auth session undefined', async () => {
			mockRedisClient.get.mockResolvedValueOnce(null);

			await expect(service.getUser(dto)).rejects.toThrow(
				new HttpException('Auth session undefined', HttpStatus.NOT_FOUND),
			);
		});
	});
});
