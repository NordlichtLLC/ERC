import { describe, it, expect } from '@jest/globals';

import { TestUtils } from '../../../src/utils/testUtils.ts';
import { useE2ETestContext } from '../../helpers/hooks.ts';
import type * as DTO from '../../../src/modules/accounts/dto/account.dto.ts';

import request from 'supertest';

describe('PATCH /changeEmailSession/confirm', () => {
	const E2Econtext = useE2ETestContext();

	const optionalFieldsCases = [{ statusCode: true }, { statusCode: false }, {}];

	const data = { emailChangeId: 'email-changing:1:test', emailChangeToken: 'Test Token' };

	const minutesTTL = 30;

	it.each(optionalFieldsCases)('Interceptor Success Test', async optionalFields => {
		const accountAttrs = TestUtils.e2e.accountTests.dataFactory();
		const modelInstance = await E2Econtext.context.accountsRepository.create(accountAttrs);

		const emailChangingData: DTO.EmailChangingRedisDto = {
			accountData: {
				id: modelInstance.id,
				newEmail: 'newtest@example.com',
			},
			id: data.emailChangeId,
			token: E2Econtext.context.cryptoWrapper.getHashedToken(data.emailChangeToken),
		};

		await E2Econtext.context.redisService
			.getClient()
			.set(data.emailChangeId, JSON.stringify(emailChangingData), 'EX', minutesTTL * 60);

		const dto = TestUtils.e2e.accountTests.DTOFactory({ ...optionalFields, ...data });
		const status = 200;

		const response = await request(E2Econtext.context.app.getHttpServer())
			.patch(`/account/changeEmailSession/confirm`)
			.send(dto)
			.expect(status);

		expect(response.body).toEqual({
			context: expect.any(String),
			...(dto.statusCode !== false && { statusCode: status }),
		});

		const redisRecord = await E2Econtext.context.redisService
			.getClient()
			.get(data.emailChangeId);

		expect(redisRecord).toBeNull();

		const currentAccount = await E2Econtext.context.accountsRepository.getByPk(
			modelInstance.id,
		);

		expect(currentAccount).toEqual(
			expect.objectContaining({
				email: emailChangingData.accountData.newEmail,
			}),
		);

		TestUtils.e2e.accountTests.expect.logger.info();
	});

	it.each(optionalFieldsCases)('Exception Filter Test', async optionalFields => {
		const accountAttrs = TestUtils.e2e.accountTests.dataFactory();
		const modelInstance = await E2Econtext.context.accountsRepository.create(accountAttrs);

		const emailChangingData: DTO.EmailChangingRedisDto = {
			accountData: {
				id: modelInstance.id,
				newEmail: 'newtest@example.com',
			},
			id: data.emailChangeId,
			token: E2Econtext.context.cryptoWrapper.getHashedToken(data.emailChangeToken),
		};

		await E2Econtext.context.redisService
			.getClient()
			.set(data.emailChangeId, JSON.stringify(emailChangingData), 'EX', minutesTTL * 60);

		const dto = TestUtils.e2e.accountTests.DTOFactory({
			...optionalFields,
			...data,
			emailChangeId: 'wrong',
		});
		const status = 400;

		const response = await request(E2Econtext.context.app.getHttpServer())
			.patch(`/account/changeEmailSession/confirm`)
			.send(dto)
			.expect(status);

		expect(response.body).toEqual({
			message: expect.any(String),
			statusCode: status,
		});

		const currentAccount = await E2Econtext.context.accountsRepository.getByPk(
			modelInstance.id,
		);

		expect(currentAccount).toEqual(
			expect.objectContaining({
				email: accountAttrs.email,
			}),
		);

		TestUtils.e2e.accountTests.expect.logger.warn();
	});

	it.each(optionalFieldsCases)('Validation Pipe Test', async optionalFields => {
		const accountAttrs = TestUtils.e2e.accountTests.dataFactory();
		const modelInstance = await E2Econtext.context.accountsRepository.create(accountAttrs);

		const emailChangingData: DTO.EmailChangingRedisDto = {
			accountData: {
				id: modelInstance.id,
				newEmail: 'newtest@example.com',
			},
			id: data.emailChangeId,
			token: E2Econtext.context.cryptoWrapper.getHashedToken(data.emailChangeToken),
		};

		await E2Econtext.context.redisService
			.getClient()
			.set(data.emailChangeId, JSON.stringify(emailChangingData), 'EX', minutesTTL * 60);

		const wrongDto = {
			...optionalFields,
			emailChangeId: 123,
		};
		const status = 400;

		const response = await request(E2Econtext.context.app.getHttpServer())
			.patch(`/account/changeEmailSession/confirm`)
			.send(wrongDto)
			.expect(status);

		expect(response.body).toEqual({
			message: expect.any(String),
			statusCode: status,
		});

		const currentAccount = await E2Econtext.context.accountsRepository.getByPk(
			modelInstance.id,
		);

		expect(currentAccount).toEqual(
			expect.objectContaining({
				email: accountAttrs.email,
			}),
		);

		TestUtils.e2e.accountTests.expect.logger.warn();
	});
});
