import { describe, it, expect, beforeAll, afterAll, afterEach, beforeEach, jest } from '@jest/globals';
import { HttpException, HttpStatus, type INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { Server } from 'node:http';

import { TestApp } from '../../helpers/test-app.ts';

import { TestUtils } from '../../../src/utils/testUtils.ts';
import { AccountsRepository } from '../../../src/modules/accounts/repositories/account.repository.ts';
import * as AccountTypes from '../../../src/modules/accounts/types/account.types.ts';
import type * as DTO from '../../../src/modules/accounts/dto/account.dto.ts';
import { TestDatabase } from '../../helpers/database.ts';
import { RedisService } from '../../../src/common/redis/redis.service.ts';
import { TestRedis } from '../../helpers/redis.ts';
import { CryptoWrapperService } from '../../../src/common/cryptoWrapper/cryptoWrapper.service.ts';

describe('AccountsController (E2E)', () => {
	let app: INestApplication<Server> | undefined;
	let accountsRepository: AccountsRepository;
	let redisService: RedisService;
	let cryptoWrapper: CryptoWrapperService;

	const getApp = (): INestApplication<Server> => {
		if (!app)
			throw new HttpException(
				'E2E Test: App is not initialized',
				HttpStatus.INTERNAL_SERVER_ERROR,
			);
		return app;
	};

	beforeAll(async () => {
		app = await TestApp.start();

		accountsRepository = app.get(AccountsRepository);
		redisService = app.get(RedisService);
		cryptoWrapper = app.get(CryptoWrapperService);
	});

	beforeEach(async () => {
		await TestDatabase.clearAccounts(getApp());
		await TestRedis.clear(getApp());
	});

	afterEach(() => {
		TestUtils.e2e.accountTests.clearLoggerSpies();
	});

	afterAll(async () => {
		TestUtils.e2e.accountTests.restoreLoggerSpies();
		await TestApp.stop(getApp());
	});

	describe('PUT /info', () => {
		const optionalFieldsCases = [{ statusCode: true }, { statusCode: false }, {}];

		const oldInfo = {
			accountType: AccountTypes.AccountType.CUSTOMER,
			birthDate: '2008-04-01',
			name: 'Test name',
		};

		const futureInfo = {
			accountType: AccountTypes.AccountType.EMPLOYEE,
			birthDate: '2007-04-01',
			name: 'Updated test name',
		};

		const badInfo = {
			accountType: 'Nothing',
			birthDate: 123,
			other: false,
		};

		it.each(optionalFieldsCases)('Interceptor Success Test', async optionalField => {
			const accountAttrs = TestUtils.e2e.accountTests.dataFactory(oldInfo);
			const modelInstance = await accountsRepository.create(accountAttrs);
			const status = 200;

			const dto = TestUtils.e2e.accountTests.DTOFactory({
				...futureInfo,
				...optionalField,
				accountId: modelInstance.id,
			});

			const response = await request(getApp().getHttpServer())
				.put(`/account/info`)
				.send(dto)
				.expect(status);

			expect(response.body).toEqual({
				context: expect.any(String),
				...(dto.statusCode !== false && { statusCode: status }),
			});

			const updatedAccount = await accountsRepository.getByPk(modelInstance.id);

			expect(updatedAccount).toEqual(
				expect.objectContaining({
					type: futureInfo.accountType,
					birthDate: futureInfo.birthDate,
					name: futureInfo.name,
				}),
			);

			TestUtils.e2e.accountTests.expect.logger.info();
		});

		it.each(optionalFieldsCases)('Exception Filter Test', async optionalField => {
			const accountAttrs = TestUtils.e2e.accountTests.dataFactory(oldInfo);
			const modelInstance = await accountsRepository.create(accountAttrs);
			const status = 404;

			const dto = TestUtils.e2e.accountTests.DTOFactory({
				...futureInfo,
				...optionalField,
				accountId: modelInstance.id + 99999,
			});

			const response = await request(getApp().getHttpServer())
				.put(`/account/info`)
				.send(dto)
				.expect(status);

			expect(response.body).toEqual({
				message: expect.any(String),
				statusCode: status,
			});

			const currentAccount = await accountsRepository.getByPk(modelInstance.id);

			expect(currentAccount).toEqual(
				expect.objectContaining({
					type: oldInfo.accountType,
					birthDate: oldInfo.birthDate,
					name: oldInfo.name,
				}),
			);

			TestUtils.e2e.accountTests.expect.logger.warn();
		});

		it.each(optionalFieldsCases)('Validation Pipe Test', async optionalField => {
			const accountAttrs = TestUtils.e2e.accountTests.dataFactory(oldInfo);
			const modelInstance = await accountsRepository.create(accountAttrs);
			const status = 400;

			const dto = TestUtils.e2e.accountTests.DTOFactory({
				...badInfo,
				...optionalField,
				accountId: modelInstance.id,
			});

			const response = await request(getApp().getHttpServer())
				.put(`/account/info`)
				.send(dto)
				.expect(status);

			expect(response.body).toEqual({
				message: expect.any(String),
				statusCode: status,
			});

			const currentAccount = await accountsRepository.getByPk(modelInstance.id);

			expect(currentAccount).toEqual(
				expect.objectContaining({
					type: oldInfo.accountType,
					birthDate: oldInfo.birthDate,
					name: oldInfo.name,
				}),
			);

			TestUtils.e2e.accountTests.expect.logger.warn();
		});
	});

	describe('PATCH /changeEmailSession/confirm', () => {
		const optionalFieldsCases = [{ statusCode: true }, { statusCode: false }, {}];

		const data = { emailChangeId: 'email-changing:1:test', emailChangeToken: 'Test Token' };

		const minutesTTL = 30;

		it.each(optionalFieldsCases)('Interceptor Success Test', async optionalFields => {
			const accountAttrs = TestUtils.e2e.accountTests.dataFactory();
			const modelInstance = await accountsRepository.create(accountAttrs);

			const emailChangingData: DTO.EmailChangingRedisDto = {
				accountData: {
					id: modelInstance.id,
					newEmail: 'newtest@example.com',
				},
				id: data.emailChangeId,
				token: cryptoWrapper.getHashedToken(data.emailChangeToken),
			};

			await redisService
				.getClient()
				.set(data.emailChangeId, JSON.stringify(emailChangingData), 'EX', minutesTTL * 60);

			const dto = TestUtils.e2e.accountTests.DTOFactory({ ...optionalFields, ...data });
			const status = 200;

			const response = await request(getApp().getHttpServer())
				.patch(`/account/changeEmailSession/confirm`)
				.send(dto)
				.expect(status);

			expect(response.body).toEqual({
				context: expect.any(String),
				...(dto.statusCode !== false && { statusCode: status }),
			});

			const redisRecord = await redisService.getClient().get(data.emailChangeId);

			expect(redisRecord).toBeNull();

			const currentAccount = await accountsRepository.getByPk(modelInstance.id);

			expect(currentAccount).toEqual(
				expect.objectContaining({
					email: emailChangingData.accountData.newEmail,
				}),
			);

			TestUtils.e2e.accountTests.expect.logger.info();
		});

		it.each(optionalFieldsCases)('Exception Filter Test', async optionalFields => {
			const accountAttrs = TestUtils.e2e.accountTests.dataFactory();
			const modelInstance = await accountsRepository.create(accountAttrs);

			const emailChangingData: DTO.EmailChangingRedisDto = {
				accountData: {
					id: modelInstance.id,
					newEmail: 'newtest@example.com',
				},
				id: data.emailChangeId,
				token: cryptoWrapper.getHashedToken(data.emailChangeToken),
			};

			await redisService
				.getClient()
				.set(data.emailChangeId, JSON.stringify(emailChangingData), 'EX', minutesTTL * 60);

			const dto = TestUtils.e2e.accountTests.DTOFactory({ ...optionalFields, ...data, emailChangeId: 'wrong' });
			const status = 400;

			const response = await request(getApp().getHttpServer())
				.patch(`/account/changeEmailSession/confirm`)
				.send(dto)
				.expect(status);

			expect(response.body).toEqual({
				message: expect.any(String),
				statusCode: status,
			});

			const currentAccount = await accountsRepository.getByPk(modelInstance.id);

			expect(currentAccount).toEqual(
				expect.objectContaining({
					email: accountAttrs.email,
				}),
			);

			TestUtils.e2e.accountTests.expect.logger.warn();
		});

		it.each(optionalFieldsCases)('Validation Pipe Test', async optionalFields => {
			const accountAttrs = TestUtils.e2e.accountTests.dataFactory();
			const modelInstance = await accountsRepository.create(accountAttrs);

			const emailChangingData: DTO.EmailChangingRedisDto = {
				accountData: {
					id: modelInstance.id,
					newEmail: 'newtest@example.com',
				},
				id: data.emailChangeId,
				token: cryptoWrapper.getHashedToken(data.emailChangeToken),
			};

			await redisService
				.getClient()
				.set(data.emailChangeId, JSON.stringify(emailChangingData), 'EX', minutesTTL * 60);

			const wrongDto = {
				...optionalFields,
				emailChangeId: 123,
			};
			const status = 400;

			const response = await request(getApp().getHttpServer())
				.patch(`/account/changeEmailSession/confirm`)
				.send(wrongDto)
				.expect(status);

			expect(response.body).toEqual({
				message: expect.any(String),
				statusCode: status,
			});

			const currentAccount = await accountsRepository.getByPk(modelInstance.id);

			expect(currentAccount).toEqual(
				expect.objectContaining({
					email: accountAttrs.email,
				}),
			);

			TestUtils.e2e.accountTests.expect.logger.warn();
		});
	});

	describe('POST /changeEmailSession', () => {
		const optionalFieldsCases = [{ statusCode: true }, { statusCode: false }, {}];

		const newEmail = 'newtest@example.com';
		const badNewEmail = 123;
		
		
		it.each(optionalFieldsCases)('Interceptor Success Test', async (optionalFields) => {
			const accountAttrs = TestUtils.e2e.accountTests.dataFactory();
			const modelInstance = await accountsRepository.create(accountAttrs);

			const dto = TestUtils.e2e.accountTests.DTOFactory({ ...optionalFields, newEmail, accountId: modelInstance.id });
			const status = 201;

			const redisUUID = cryptoWrapper.getUUID();
			const redisId = `email-changing:1:${redisUUID}`
			const redisToken = cryptoWrapper.getToken();

			jest.spyOn(cryptoWrapper, 'getUUID').mockReturnValue(redisUUID);
			jest.spyOn(cryptoWrapper, 'getToken').mockReturnValue(redisToken);

			const response = await request(getApp().getHttpServer())
				.post(`/account/changeEmailSession`)
				.send(dto)
				.expect(status);

			expect(response.body).toEqual({
				context: expect.any(String),
				...(dto.statusCode !== false && { statusCode: status }),
			});


			const currentRedisRecord = await redisService.getClient().get(redisId);

			expect(currentRedisRecord).not.toBeNull();

			expect(JSON.parse(currentRedisRecord ?? '{}')).toEqual({
				id: redisId,
				token: cryptoWrapper.getHashedToken(redisToken),
				accountData: {
					id: modelInstance.id,
					newEmail
				}
			});

			TestUtils.e2e.accountTests.expect.logger.info();
		});


		it.each(optionalFieldsCases)('Exception Filter Test', async (optionalFields) => {
			const accountAttrs = TestUtils.e2e.accountTests.dataFactory();
			const modelInstance = await accountsRepository.create(accountAttrs);

			const dto = TestUtils.e2e.accountTests.DTOFactory({ ...optionalFields, newEmail, accountId: modelInstance.id + 99999 });
			const status = 404;

			const redisUUID = cryptoWrapper.getUUID();
			const redisId = `email-changing:1:${redisUUID}`
			const redisToken = cryptoWrapper.getToken();

			jest.spyOn(cryptoWrapper, 'getUUID').mockReturnValue(redisUUID);
			jest.spyOn(cryptoWrapper, 'getToken').mockReturnValue(redisToken);

			const response = await request(getApp().getHttpServer())
				.post(`/account/changeEmailSession`)
				.send(dto)
				.expect(status);

			expect(response.body).toEqual({
				message: expect.any(String),
				statusCode: status,
			});

			const currentRedisRecord = await redisService.getClient().get(redisId);

			expect(currentRedisRecord).toBeNull();

			TestUtils.e2e.accountTests.expect.logger.warn();
		});


		it.each(optionalFieldsCases)('Validation Pipe Test', async (optionalFields) => {
			const dto = TestUtils.e2e.accountTests.DTOFactory({ ...optionalFields, newEmail: badNewEmail });
			const status = 400;

			const response = await request(getApp().getHttpServer())
				.post(`/account/changeEmailSession`)
				.send(dto)
				.expect(status);

			expect(response.body).toEqual({
				message: expect.any(String),
				statusCode: status,
			});

			TestUtils.e2e.accountTests.expect.logger.warn();
		});
	});

	describe('PATCH /setPassword', () => {
		const optionalFieldsCases = [{ statusCode: true }, { statusCode: false }, {}];

		const oldPassword = 'Test old password'
		const newPassword = 'Test new password';

		it.each(optionalFieldsCases)('Interceptor Success Test', async optionalFields => {
			const accountAttrs = TestUtils.e2e.accountTests.dataFactory({ password: oldPassword });
			const modelInstance = await accountsRepository.create(accountAttrs);

			const dto = TestUtils.e2e.accountTests.DTOFactory({ ...optionalFields, newPassword, accountId: modelInstance.id });
			const status = 200;

			jest.spyOn(cryptoWrapper, 'getBcryptHash').mockResolvedValueOnce(newPassword);

			const response = await request(getApp().getHttpServer())
				.patch(`/account/setPassword`)
				.send(dto)
				.expect(status);

			expect(response.body).toEqual({
				context: expect.any(String),
				...(dto.statusCode !== false && { statusCode: status }),
			});

			const currentAccount = await accountsRepository.getByPk(modelInstance.id);

			expect(currentAccount).toEqual(
				expect.objectContaining({
					password: dto.newPassword,
				}),
			);

			TestUtils.e2e.accountTests.expect.logger.info();
		});


		it.each(optionalFieldsCases)('Exception Filter Test', async optionalFields => {
			const accountAttrs = TestUtils.e2e.accountTests.dataFactory({ password: oldPassword });
			const modelInstance = await accountsRepository.create(accountAttrs);

			const dto = TestUtils.e2e.accountTests.DTOFactory({ ...optionalFields, newPassword, accountId: modelInstance.id + 99999 });
			const status = 404;

			jest.spyOn(cryptoWrapper, 'getBcryptHash').mockResolvedValueOnce(newPassword);

			const response = await request(getApp().getHttpServer())
				.patch(`/account/setPassword`)
				.send(dto)
				.expect(status);

			expect(response.body).toEqual({
				message: expect.any(String),
				statusCode: status,
			});

			const currentAccount = await accountsRepository.getByPk(modelInstance.id);

			expect(currentAccount).toEqual(
				expect.objectContaining({
					password: oldPassword,
				}),
			);

			TestUtils.e2e.accountTests.expect.logger.warn();
		});


		it.each(optionalFieldsCases)('Validation Pipe Test', async optionalFields => {
			const dto = TestUtils.e2e.accountTests.DTOFactory({ ...optionalFields, newPassword: 123, accountId: 'bad id' });
			const status = 400;

			const response = await request(getApp().getHttpServer())
				.patch(`/account/setPassword`)
				.send(dto)
				.expect(status);

			expect(response.body).toEqual({
				message: expect.any(String),
				statusCode: status,
			});

			TestUtils.e2e.accountTests.expect.logger.warn();
		});
	})

	describe('PATCH changePasswordSession/confirm', () => {
		const optionalFieldsCases = [{ statusCode: true }, { statusCode: false }, {}];

		const data = {
			newPassword: 'Test new password', 
			changingPasswordToken: 'Test Token'
		}

		const accountId = 1;
		const minutesTTL = 30;

		it.each(optionalFieldsCases)('Interceptor Success Test', async optionalFields => {
			const accountAttrs = TestUtils.e2e.accountTests.dataFactory();
			const modelInstance = await accountsRepository.create(accountAttrs);

			const passwordChangeId = `password-changing:${modelInstance.id}:test`

			const passwordChangingData: DTO.PasswordChangingRedisDto = {
				accountId,
				id: passwordChangeId,
				token: cryptoWrapper.getHashedToken(data.changingPasswordToken),
			};

			jest.spyOn(cryptoWrapper, 'getBcryptHash').mockResolvedValueOnce(data.newPassword);

			await redisService
				.getClient()
				.set(passwordChangeId, JSON.stringify(passwordChangingData), 'EX', minutesTTL * 60);

			const dto = TestUtils.e2e.accountTests.DTOFactory({ 
				...optionalFields, 
				...data,
				changingPasswordId: passwordChangeId,
			});
			const status = 200;

			const response = await request(getApp().getHttpServer())
				.patch(`/account/changePasswordSession/confirm`)
				.send(dto)
				.expect(status);

			expect(response.body).toEqual({
				context: expect.any(String),
				...(dto.statusCode !== false && { statusCode: status }),
			});

			const redisRecord = await redisService.getClient().get(passwordChangeId);

			expect(redisRecord).toBeNull();

			const currentAccount = await accountsRepository.getByPk(modelInstance.id);

			expect(currentAccount).toEqual(
				expect.objectContaining({
					password: dto.newPassword,
				}),
			);

			TestUtils.e2e.accountTests.expect.logger.info();
		});

		it.each(optionalFieldsCases)('Exception Filter Test', async optionalFields => {
			const accountAttrs = TestUtils.e2e.accountTests.dataFactory();
			const modelInstance = await accountsRepository.create(accountAttrs);

			const passwordChangeId = `password-changing:${modelInstance.id}:test`

			const passwordChangingData: DTO.PasswordChangingRedisDto = {
				accountId,
				id: passwordChangeId,
				token: cryptoWrapper.getHashedToken(data.changingPasswordToken),
			};

			jest.spyOn(cryptoWrapper, 'getBcryptHash').mockResolvedValueOnce(data.newPassword);

			await redisService
				.getClient()
				.set(passwordChangeId, JSON.stringify(passwordChangingData), 'EX', minutesTTL * 60);

			const dto = TestUtils.e2e.accountTests.DTOFactory({ 
				...optionalFields, 
				...data,
				changingPasswordId: 'wrong',
			});
			const status = 404;

			const response = await request(getApp().getHttpServer())
				.patch(`/account/changePasswordSession/confirm`)
				.send(dto)
				.expect(status);

			expect(response.body).toEqual({
				message: expect.any(String),
				statusCode: status,
			});

			const currentAccount = await accountsRepository.getByPk(modelInstance.id);

			expect(currentAccount).toEqual(
				expect.objectContaining({
					password: accountAttrs.password,
				}),
			);

			TestUtils.e2e.accountTests.expect.logger.warn();
		});

		it.each(optionalFieldsCases)('Validation Pipe Test', async optionalFields => {
			const wrongDto = TestUtils.e2e.accountTests.DTOFactory({ 
				...optionalFields, 
				newPassword: 123, 
				changingPasswordToken: 321,
				changingPasswordId: true,
			});
			const status = 400;

			const response = await request(getApp().getHttpServer())
				.patch(`/account/changePasswordSession/confirm`)
				.send(wrongDto)
				.expect(status);

			expect(response.body).toEqual({
				message: expect.any(String),
				statusCode: status,
			});

			TestUtils.e2e.accountTests.expect.logger.warn();
		});
	});

	describe('POST /changePasswordSession', () => {
		const optionalFieldsCases = [{ statusCode: true }, { statusCode: false }, {}];
		
		it.each(optionalFieldsCases)('Interceptor Success Test', async (optionalFields) => {
			const accountAttrs = TestUtils.e2e.accountTests.dataFactory();
			const modelInstance = await accountsRepository.create(accountAttrs);

			const dto = TestUtils.e2e.accountTests.DTOFactory({ ...optionalFields, accountId: modelInstance.id });
			const status = 201;

			const redisUUID = cryptoWrapper.getUUID();
			const redisId = `password-changing:1:${redisUUID}`
			const redisToken = cryptoWrapper.getToken();

			jest.spyOn(cryptoWrapper, 'getUUID').mockReturnValue(redisUUID);
			jest.spyOn(cryptoWrapper, 'getToken').mockReturnValue(redisToken);

			const response = await request(getApp().getHttpServer())
				.post(`/account/changePasswordSession`)
				.send(dto)
				.expect(status);

			expect(response.body).toEqual({
				context: expect.any(String),
				...(dto.statusCode !== false && { statusCode: status }),
			});


			const currentRedisRecord = await redisService.getClient().get(redisId);

			expect(currentRedisRecord).not.toBeNull();

			TestUtils.e2e.accountTests.expect.logger.info();
		});


		it.each(optionalFieldsCases)('Exception Filter Test', async (optionalFields) => {
			const accountAttrs = TestUtils.e2e.accountTests.dataFactory();
			const modelInstance = await accountsRepository.create(accountAttrs);

			const dto = TestUtils.e2e.accountTests.DTOFactory({ ...optionalFields, accountId: modelInstance.id + 99999 });
			const status = 404;

			const redisUUID = cryptoWrapper.getUUID();
			const redisId = `password-changing:1:${redisUUID}`
			const redisToken = cryptoWrapper.getToken();

			jest.spyOn(cryptoWrapper, 'getUUID').mockReturnValue(redisUUID);
			jest.spyOn(cryptoWrapper, 'getToken').mockReturnValue(redisToken);

			const response = await request(getApp().getHttpServer())
				.post(`/account/changePasswordSession`)
				.send(dto)
				.expect(status);

			expect(response.body).toEqual({
				message: expect.any(String),
				statusCode: status,
			});

			const currentRedisRecord = await redisService.getClient().get(redisId);

			expect(currentRedisRecord).toBeNull();

			TestUtils.e2e.accountTests.expect.logger.warn();
		});


		it.each(optionalFieldsCases)('Validation Pipe Test', async (optionalFields) => {
			const dto = TestUtils.e2e.accountTests.DTOFactory({ ...optionalFields, accountId: "one" });
			const status = 400;

			const response = await request(getApp().getHttpServer())
				.post(`/account/changePasswordSession`)
				.send(dto)
				.expect(status);

			expect(response.body).toEqual({
				message: expect.any(String),
				statusCode: status,
			});

			TestUtils.e2e.accountTests.expect.logger.warn();
		});
	});

	describe('PATCH /:subjectId/unblock', () => {
		const optionalFieldsCases = [
			{ statusCode: true }, 
			{ statusCode: false }, 
			{ reason: 'Test'},
			{ statusCode: true, reason: 'Test' }, 
			{ statusCode: false, reason: 'Test' }, 
			{}
		];

		it.each(optionalFieldsCases)('Interceptor Success Test', async optionalFieldsCase => {
			const subjectAccountAttrs = TestUtils.e2e.accountTests.dataFactory({ isBlocked: true });
			const subjectModelInstance = await accountsRepository.create(subjectAccountAttrs);

			const executerAccountAttrs = TestUtils.e2e.accountTests.dataFactory();
			const executerModelInstance = await accountsRepository.create(executerAccountAttrs);

			const paramDto = TestUtils.e2e.accountTests.DTOFactory({ subjectId: subjectModelInstance.id });
			const bodyDto = TestUtils.e2e.accountTests.DTOFactory({ 
				...optionalFieldsCase,
				executerId:  executerModelInstance.id,
				...(optionalFieldsCase.reason && { reason: optionalFieldsCase.reason })
			});
			const status = 200;


			const response = await request(getApp().getHttpServer())
				.patch(`/account/${paramDto.subjectId}/unblock`)
				.send(bodyDto)
				.expect(status);

			expect(response.body).toEqual({
				context: expect.any(String),
				...(bodyDto.statusCode !== false && { statusCode: status }),
			});

			const currentSubjectAccount = await accountsRepository.getByPk(subjectModelInstance.id);

			expect(currentSubjectAccount).toEqual(
				expect.objectContaining({
					isBlocked: false,
				}),
			);

			TestUtils.e2e.accountTests.expect.logger.info();
		})


		it.each(optionalFieldsCases)('Exception Filter Test', async optionalFieldsCase => {
			const subjectAccountAttrs = TestUtils.e2e.accountTests.dataFactory({ isBlocked: true });
			const subjectModelInstance = await accountsRepository.create(subjectAccountAttrs);

			const executerAccountAttrs = TestUtils.e2e.accountTests.dataFactory();
			const executerModelInstance = await accountsRepository.create(executerAccountAttrs);

			const paramDto = TestUtils.e2e.accountTests.DTOFactory({ subjectId: subjectModelInstance.id + 999 });
			const bodyDto = TestUtils.e2e.accountTests.DTOFactory({ 
				...optionalFieldsCase,
				executerId:  executerModelInstance.id,
				...(optionalFieldsCase.reason && { reason: optionalFieldsCase.reason })
			});
			const status = 404;


			const response = await request(getApp().getHttpServer())
				.patch(`/account/${paramDto.subjectId}/unblock`)
				.send(bodyDto)
				.expect(status);

			expect(response.body).toEqual({
				message: expect.any(String),
				statusCode: status,
			});

			const currentSubjectAccount = await accountsRepository.getByPk(subjectModelInstance.id);

			expect(currentSubjectAccount).toEqual(
				expect.objectContaining({
					isBlocked: subjectAccountAttrs.isBlocked,
				}),
			);

			TestUtils.e2e.accountTests.expect.logger.warn();
		})


		it.each(optionalFieldsCases)('Validation Pipe Test', async optionalFieldsCase => {
			const subjectAccountAttrs = TestUtils.e2e.accountTests.dataFactory({ isBlocked: true });
			const subjectModelInstance = await accountsRepository.create(subjectAccountAttrs);

			const paramDto = TestUtils.e2e.accountTests.DTOFactory({ subjectId: "one" });
			const bodyDto = TestUtils.e2e.accountTests.DTOFactory({ 
				...optionalFieldsCase,
				executerId:  "two",
				...(optionalFieldsCase.reason && { reason: optionalFieldsCase.reason })
			});
			const status = 400;


			const response = await request(getApp().getHttpServer())
				.patch(`/account/${paramDto.subjectId}/unblock`)
				.send(bodyDto)
				.expect(status);

			expect(response.body).toEqual({
				message: expect.any(String),
				statusCode: status,
			});

			const currentSubjectAccount = await accountsRepository.getByPk(subjectModelInstance.id);

			expect(currentSubjectAccount).toEqual(
				expect.objectContaining({
					isBlocked: subjectAccountAttrs.isBlocked,
				}),
			);

			TestUtils.e2e.accountTests.expect.logger.warn();
		})
	})

	describe('PATCH /:subjectId/block', () => {
		const optionalFieldsCases = [
			{ statusCode: true }, 
			{ statusCode: false }, 
			{ reason: 'Test'},
			{ statusCode: true, reason: 'Test' }, 
			{ statusCode: false, reason: 'Test' }, 
			{}
		];

		it.each(optionalFieldsCases)('Interceptor Success Test', async optionalFieldsCase => {
			const subjectAccountAttrs = TestUtils.e2e.accountTests.dataFactory({ isBlocked: false });
			const subjectModelInstance = await accountsRepository.create(subjectAccountAttrs);

			const executerAccountAttrs = TestUtils.e2e.accountTests.dataFactory();
			const executerModelInstance = await accountsRepository.create(executerAccountAttrs);

			const paramDto = TestUtils.e2e.accountTests.DTOFactory({ subjectId: subjectModelInstance.id });
			const bodyDto = TestUtils.e2e.accountTests.DTOFactory({ 
				...optionalFieldsCase,
				executerId:  executerModelInstance.id,
				...(optionalFieldsCase.reason && { reason: optionalFieldsCase.reason })
			});
			const status = 200;


			const response = await request(getApp().getHttpServer())
				.patch(`/account/${paramDto.subjectId}/block`)
				.send(bodyDto)
				.expect(status);

			expect(response.body).toEqual({
				context: expect.any(String),
				...(bodyDto.statusCode !== false && { statusCode: status }),
			});

			const currentSubjectAccount = await accountsRepository.getByPk(subjectModelInstance.id);

			expect(currentSubjectAccount).toEqual(
				expect.objectContaining({
					isBlocked: true,
				}),
			);

			TestUtils.e2e.accountTests.expect.logger.info();
		})


		it.each(optionalFieldsCases)('Exception Filter Test', async optionalFieldsCase => {
			const subjectAccountAttrs = TestUtils.e2e.accountTests.dataFactory({ isBlocked: false });
			const subjectModelInstance = await accountsRepository.create(subjectAccountAttrs);

			const executerAccountAttrs = TestUtils.e2e.accountTests.dataFactory();
			const executerModelInstance = await accountsRepository.create(executerAccountAttrs);

			const paramDto = TestUtils.e2e.accountTests.DTOFactory({ subjectId: subjectModelInstance.id + 999 });
			const bodyDto = TestUtils.e2e.accountTests.DTOFactory({ 
				...optionalFieldsCase,
				executerId:  executerModelInstance.id,
				...(optionalFieldsCase.reason && { reason: optionalFieldsCase.reason })
			});
			const status = 404;


			const response = await request(getApp().getHttpServer())
				.patch(`/account/${paramDto.subjectId}/block`)
				.send(bodyDto)
				.expect(status);

			expect(response.body).toEqual({
				message: expect.any(String),
				statusCode: status,
			});

			const currentSubjectAccount = await accountsRepository.getByPk(subjectModelInstance.id);

			expect(currentSubjectAccount).toEqual(
				expect.objectContaining({
					isBlocked: subjectAccountAttrs.isBlocked,
				}),
			);

			TestUtils.e2e.accountTests.expect.logger.warn();
		})


		it.each(optionalFieldsCases)('Validation Pipe Test', async optionalFieldsCase => {
			const subjectAccountAttrs = TestUtils.e2e.accountTests.dataFactory({ isBlocked: false });
			const subjectModelInstance = await accountsRepository.create(subjectAccountAttrs);

			const paramDto = TestUtils.e2e.accountTests.DTOFactory({ subjectId: "one" });
			const bodyDto = TestUtils.e2e.accountTests.DTOFactory({ 
				...optionalFieldsCase,
				executerId:  "two",
				...(optionalFieldsCase.reason && { reason: optionalFieldsCase.reason })
			});
			const status = 400;


			const response = await request(getApp().getHttpServer())
				.patch(`/account/${paramDto.subjectId}/block`)
				.send(bodyDto)
				.expect(status);

			expect(response.body).toEqual({
				message: expect.any(String),
				statusCode: status,
			});

			const currentSubjectAccount = await accountsRepository.getByPk(subjectModelInstance.id);

			expect(currentSubjectAccount).toEqual(
				expect.objectContaining({
					isBlocked: subjectAccountAttrs.isBlocked,
				}),
			);

			TestUtils.e2e.accountTests.expect.logger.warn();
		})
	})
});
