import { describe, it, expect, jest } from '@jest/globals';

import { TestUtils } from '../../../src/utils/testUtils.ts';
import { useE2ETestContext } from '../../helpers/hooks.ts';

import request from 'supertest';

describe('POST /changeEmailSession', () => {
	const E2Econtext = useE2ETestContext();

	const optionalFieldsCases = [{ statusCode: true }, { statusCode: false }, {}];

	const newEmail = 'newtest@example.com';
	const badNewEmail = 123;

	it.each(optionalFieldsCases)('Interceptor Success Test', async optionalFields => {
		const accountAttrs = TestUtils.e2e.accountTests.dataFactory();
		const modelInstance = await E2Econtext.context.accountsRepository.create(accountAttrs);

		const dto = TestUtils.e2e.accountTests.DTOFactory({
			...optionalFields,
			newEmail,
			accountId: modelInstance.id,
		});
		const status = 201;

		const redisUUID = E2Econtext.context.cryptoWrapper.getUUID();
		const redisId = `email-changing:1:${redisUUID}`;
		const redisToken = E2Econtext.context.cryptoWrapper.getToken();

		jest.spyOn(E2Econtext.context.cryptoWrapper, 'getUUID').mockReturnValue(redisUUID);
		jest.spyOn(E2Econtext.context.cryptoWrapper, 'getToken').mockReturnValue(redisToken);

		const response = await request(E2Econtext.context.app.getHttpServer())
			.post(`/account/changeEmailSession`)
			.send(dto)
			.expect(status);

		expect(response.body).toEqual({
			context: expect.any(String),
			...(dto.statusCode !== false && { statusCode: status }),
		});

		const currentRedisRecord = await E2Econtext.context.redisService.getClient().get(redisId);

		expect(currentRedisRecord).not.toBeNull();

		expect(JSON.parse(currentRedisRecord ?? '{}')).toEqual({
			id: redisId,
			token: E2Econtext.context.cryptoWrapper.getHashedToken(redisToken),
			accountData: {
				id: modelInstance.id,
				newEmail,
			},
		});

		TestUtils.e2e.accountTests.expect.logger.info();
	});

	it.each(optionalFieldsCases)('Exception Filter Test', async optionalFields => {
		const accountAttrs = TestUtils.e2e.accountTests.dataFactory();
		const modelInstance = await E2Econtext.context.accountsRepository.create(accountAttrs);

		const dto = TestUtils.e2e.accountTests.DTOFactory({
			...optionalFields,
			newEmail,
			accountId: modelInstance.id + 99999,
		});
		const status = 404;

		const redisUUID = E2Econtext.context.cryptoWrapper.getUUID();
		const redisId = `email-changing:1:${redisUUID}`;
		const redisToken = E2Econtext.context.cryptoWrapper.getToken();

		jest.spyOn(E2Econtext.context.cryptoWrapper, 'getUUID').mockReturnValue(redisUUID);
		jest.spyOn(E2Econtext.context.cryptoWrapper, 'getToken').mockReturnValue(redisToken);

		const response = await request(E2Econtext.context.app.getHttpServer())
			.post(`/account/changeEmailSession`)
			.send(dto)
			.expect(status);

		expect(response.body).toEqual({
			message: expect.any(String),
			statusCode: status,
		});

		const currentRedisRecord = await E2Econtext.context.redisService.getClient().get(redisId);

		expect(currentRedisRecord).toBeNull();

		TestUtils.e2e.accountTests.expect.logger.warn();
	});

	it.each(optionalFieldsCases)('Validation Pipe Test', async optionalFields => {
		const dto = TestUtils.e2e.accountTests.DTOFactory({
			...optionalFields,
			newEmail: badNewEmail,
		});
		const status = 400;

		const response = await request(E2Econtext.context.app.getHttpServer())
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
