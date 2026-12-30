import { describe, it, expect } from '@jest/globals';

import type * as DTO from '../../../src/modules/authentication/dto/session.dto.ts';
import { TestUtils } from '../../../src/utils/testUtils.ts';
import { useE2ETestContext } from '../../helpers/hooks.ts';

import request from 'supertest';

describe('POST /compare', () => {
	const E2Econtext = useE2ETestContext();

	const optionalFieldsCases = TestUtils.getAllOptionsCases({
		statusCode: [true, false, undefined],
	});

	const sessionId = 'Test Session Id';

	const daysTTL = 30;

	it.each(optionalFieldsCases)('Interceptor Success Test', async optionalField => {
		const loadData: DTO.SessionRedisDataDto = {
			sessionKey: 'test key',
			userId: 1,
		};
		await E2Econtext.context.redisService
			.getClient()
			.set(sessionId, JSON.stringify(loadData), 'EX', 60 * 60 * 24 * daysTTL);
		const status = 200;

		const dto = TestUtils.e2e.accountTests.DTOFactory({
			sessionId,
			...optionalField,
		});

		const response = await request(E2Econtext.context.app.getHttpServer())
			.delete(`/session`)
			.send(dto)
			.expect(status);

		expect(response.body).toEqual({
			context: expect.any(String),
			...(dto.statusCode !== false && { statusCode: status }),
		});

		const currentRedisRecord = await E2Econtext.context.redisService.getClient().get(sessionId);
		expect(currentRedisRecord).toBeNull();

		TestUtils.e2e.expect.logger.info();
	});

	it.each(optionalFieldsCases)('Exeception Filter Test', async optionalField => {
		const loadData: DTO.SessionRedisDataDto = {
			sessionKey: 'test key',
			userId: 1,
		};
		await E2Econtext.context.redisService
			.getClient()
			.set(sessionId, JSON.stringify(loadData), 'EX', 60 * 60 * 24 * daysTTL);
		const status = 404;

		const dto = TestUtils.e2e.accountTests.DTOFactory({
			sessionId: 'Bad test id',
			...optionalField,
		});

		const response = await request(E2Econtext.context.app.getHttpServer())
			.delete(`/session`)
			.send(dto)
			.expect(status);

		expect(response.body).toEqual({
			message: expect.any(String),
			statusCode: status,
		});

		const currentRedisRecord = await E2Econtext.context.redisService.getClient().get(sessionId);
		expect(currentRedisRecord).not.toBeNull();

		TestUtils.e2e.expect.logger.warn();
	});

	it.each(optionalFieldsCases)('Validation Pipe Test', async optionalField => {
		const loadData: DTO.SessionRedisDataDto = {
			sessionKey: 'test key',
			userId: 1,
		};
		await E2Econtext.context.redisService
			.getClient()
			.set(sessionId, JSON.stringify(loadData), 'EX', 60 * 60 * 24 * daysTTL);
		const status = 400;

		const dto = TestUtils.e2e.accountTests.DTOFactory({
			sessionId: 123,
			...optionalField,
		});

		const response = await request(E2Econtext.context.app.getHttpServer())
			.delete(`/session`)
			.send(dto)
			.expect(status);

		expect(response.body).toEqual({
			message: expect.any(String),
			statusCode: status,
		});

		const currentRedisRecord = await E2Econtext.context.redisService.getClient().get(sessionId);
		expect(currentRedisRecord).not.toBeNull();

		TestUtils.e2e.expect.logger.warn();
	});
});
