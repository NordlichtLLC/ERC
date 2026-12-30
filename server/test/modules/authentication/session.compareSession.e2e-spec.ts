import { describe, it, expect } from '@jest/globals';

import type * as DTO from '../../../src/modules/authentication/dto/session.dto.ts';
import { TestUtils } from '../../../src/utils/testUtils.ts';
import { useE2ETestContext } from '../../helpers/hooks.ts';

import request from 'supertest';

describe('POST /compare', () => {
	const E2Econtext = useE2ETestContext();

	const optionalFieldsCases = TestUtils.getAllOptionsCases({
		statusCode: [true, false, undefined],
		result: [true, false],
	});

	const generalData = {
		sessionKey: 'Test Session Key',
		sessionId: 'Test Session Id',
	};

	const badGeneralData = {
		sessionKey: 'Bad Test Session Key',
		sessionId: 'Test Session Id',
	};

	const daysTTL = 30;

	it.each(optionalFieldsCases)('Interceptor Success Test', async optionalField => {
		const hashedKey = E2Econtext.context.cryptoWrapper.getHashedToken(generalData.sessionKey);

		const loadData: DTO.SessionRedisDataDto = {
			sessionKey: hashedKey,
			userId: 1,
		};
		await E2Econtext.context.redisService
			.getClient()
			.set(generalData.sessionId, JSON.stringify(loadData), 'EX', 60 * 60 * 24 * daysTTL);
		const status = 201;

		const dto = TestUtils.e2e.accountTests.DTOFactory({
			...(optionalField.result ? generalData : badGeneralData),
			statusCode: optionalField.statusCode,
		});

		const response = await request(E2Econtext.context.app.getHttpServer())
			.post(`/session/compare`)
			.send(dto)
			.expect(status);

		expect(response.body).toEqual({
			context: expect.any(String),
			container: {
				result: optionalField.result,
			},
			...(dto.statusCode !== false && { statusCode: status }),
		});

		TestUtils.e2e.expect.logger.info();
	});

	it.each(optionalFieldsCases)('Exception Filter Test', async optionalField => {
		const hashedKey = E2Econtext.context.cryptoWrapper.getHashedToken(generalData.sessionKey);

		const loadData: DTO.SessionRedisDataDto = {
			sessionKey: hashedKey,
			userId: 1,
		};
		await E2Econtext.context.redisService
			.getClient()
			.set(generalData.sessionId, JSON.stringify(loadData), 'EX', 60 * 60 * 24 * daysTTL);
		const status = 404;

		const dto = TestUtils.e2e.accountTests.DTOFactory({
			statusCode: optionalField.statusCode,
			sessionId: 'Bad session Id',
			sessionKey: optionalField.result ? generalData.sessionKey : badGeneralData.sessionKey,
		});

		const response = await request(E2Econtext.context.app.getHttpServer())
			.post(`/session/compare`)
			.send(dto)
			.expect(status);

		expect(response.body).toEqual({
			message: expect.any(String),
			statusCode: status,
		});

		TestUtils.e2e.expect.logger.warn();
	});

	it.each(optionalFieldsCases)('Validation Pipe Test', async optionalField => {
		const hashedKey = E2Econtext.context.cryptoWrapper.getHashedToken(generalData.sessionKey);

		const loadData: DTO.SessionRedisDataDto = {
			sessionKey: hashedKey,
			userId: 1,
		};
		await E2Econtext.context.redisService
			.getClient()
			.set(generalData.sessionId, JSON.stringify(loadData), 'EX', 60 * 60 * 24 * daysTTL);
		const status = 400;

		const dto = TestUtils.e2e.accountTests.DTOFactory({
			statusCode: optionalField.statusCode,
			sessionId: 123,
			sessionKey: optionalField.result ? generalData.sessionKey : badGeneralData.sessionKey,
		});

		const response = await request(E2Econtext.context.app.getHttpServer())
			.post(`/session/compare`)
			.send(dto)
			.expect(status);

		expect(response.body).toEqual({
			message: expect.any(String),
			statusCode: status,
		});

		TestUtils.e2e.expect.logger.warn();
	});
});
