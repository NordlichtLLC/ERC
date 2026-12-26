import { describe, it, expect, jest } from '@jest/globals';

import { TestUtils } from '../../../src/utils/testUtils.ts';
import { useE2ETestContext } from '../../helpers/hooks.ts';

import request from 'supertest';

describe('POST emailConfirm', () => {
	const E2Econtext = useE2ETestContext();

	const optionalFieldsCases = [{ statusCode: true }, { statusCode: false }, {}];

	const accountData = {
		email: 'test@example.com',
		name: 'Test name',
		password: 'Test password',
		birthDate: '2008-01-04',
		type: 'customer',
	};

	const badAccountData = {
		email: 111,
		name: 'Test name',
		password: 'Test password',
		birthDate: '2008-01-04',
		type: 'customers',
	};

	it.each(optionalFieldsCases)('Interceptor Success Test', async optionalFields => {
		const dto = TestUtils.e2e.accountTests.DTOFactory({
			...optionalFields,
			accountData,
		});
		const status = 201;

		const uuid = E2Econtext.context.cryptoWrapper.getUUID();
		const redisId = `email-confirmation:${accountData.email}:${uuid}`;

		jest.spyOn(E2Econtext.context.cryptoWrapper, 'getUUID').mockReturnValueOnce(uuid);

		const response = await request(E2Econtext.context.app.getHttpServer())
			.post(`/account/emailConfirm`)
			.send(dto)
			.expect(status);

		expect(response.body).toEqual({
			context: expect.any(String),
			...(dto.statusCode !== false && { statusCode: status }),
		});

		const redisRecord = await E2Econtext.context.redisService.getClient().get(redisId);

		expect(redisRecord).not.toBeNull();

		TestUtils.e2e.accountTests.expect.logger.info();
	});

	it.each(optionalFieldsCases)('Exception Filter Test', async optionalFields => {
		const dto = TestUtils.e2e.accountTests.DTOFactory({
			...optionalFields,
			accountData,
		});
		const status = 409;

		const conflictAccountAttrs = TestUtils.e2e.accountTests.dataFactory({
			email: dto.accountData.email,
		});
		await E2Econtext.context.accountsRepository.create(conflictAccountAttrs);

		const response = await request(E2Econtext.context.app.getHttpServer())
			.post(`/account/emailConfirm`)
			.send(dto)
			.expect(status);

		expect(response.body).toEqual({
			message: expect.any(String),
			statusCode: status,
		});

		TestUtils.e2e.accountTests.expect.logger.warn();
	});

	it.each(optionalFieldsCases)('Validation Pipe Test', async optionalFields => {
		const dto = TestUtils.e2e.accountTests.DTOFactory({
			...optionalFields,
			accountData: badAccountData,
		});
		const status = 400;

		const response = await request(E2Econtext.context.app.getHttpServer())
			.post(`/account/emailConfirm`)
			.send(dto)
			.expect(status);

		expect(response.body).toEqual({
			message: expect.any(String),
			statusCode: status,
		});

		TestUtils.e2e.accountTests.expect.logger.warn();
	});
});
