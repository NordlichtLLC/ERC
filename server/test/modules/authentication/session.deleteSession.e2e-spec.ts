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

	const daysTTL = 30;

	const sessionData = {
		sessionId: 'TestExecuterId',
		sessionKey: 'TestExecuterKey',
	};
	const badSessionData = {
		sessionId: sessionData.sessionId,
		sessionKey: 'BadExecuterKey',
	};
	const cookie = `session=${encodeURIComponent(JSON.stringify(sessionData))}`;
	const badCookie = `session=${encodeURIComponent(JSON.stringify(badSessionData))}`;

	it.each(optionalFieldsCases)('Interceptor Success Test', async optionalField => {
		const loadData: DTO.SessionRedisDataDto = {
			sessionKey: E2Econtext.context.cryptoWrapper.getHashedToken(sessionData.sessionKey),
			userId: 1,
		};
		await E2Econtext.context.redisService
			.getClient()
			.set(sessionData.sessionId, JSON.stringify(loadData), 'EX', 60 * 60 * 24 * daysTTL);

		const status = 200;

		const dto = TestUtils.e2e.accountTests.DTOFactory({
			sessionId: sessionData.sessionId,
			...optionalField,
		});

		const response = await request(E2Econtext.context.app.getHttpServer())
			.delete(`/session`)
			.send(dto)
			.expect(status)
			.set('Cookie', cookie);

		expect(response.body).toEqual({
			context: expect.any(String),
			...(dto.statusCode !== false && { statusCode: status }),
		});

		const currentRedisRecord = await E2Econtext.context.redisService
			.getClient()
			.get(sessionData.sessionId);
		expect(currentRedisRecord).toBeNull();

		TestUtils.e2e.expect.logger.info();
	});

	it.each(optionalFieldsCases)('Exeception Filter Test', async optionalField => {
		const loadData: DTO.SessionRedisDataDto = {
			sessionKey: E2Econtext.context.cryptoWrapper.getHashedToken(sessionData.sessionKey),
			userId: 1,
		};
		await E2Econtext.context.redisService
			.getClient()
			.set('other-id', JSON.stringify(loadData), 'EX', 60 * 60 * 24 * daysTTL);
		const status = 404;

		const dto = TestUtils.e2e.accountTests.DTOFactory({
			sessionId: sessionData.sessionId,
			...optionalField,
		});

		const response = await request(E2Econtext.context.app.getHttpServer())
			.delete(`/session`)
			.send(dto)
			.expect(status)
			.set('Cookie', cookie);

		expect(response.body).toEqual({
			message: expect.any(String),
			statusCode: status,
		});

		const currentRedisRecord = await E2Econtext.context.redisService
			.getClient()
			.get('other-id');
		expect(currentRedisRecord).not.toBeNull();

		TestUtils.e2e.expect.logger.warn();
	});

	it.each(optionalFieldsCases)('Validation Pipe Test', async optionalField => {
		const loadData: DTO.SessionRedisDataDto = {
			sessionKey: E2Econtext.context.cryptoWrapper.getHashedToken(sessionData.sessionKey),
			userId: 1,
		};
		await E2Econtext.context.redisService
			.getClient()
			.set(sessionData.sessionId, JSON.stringify(loadData), 'EX', 60 * 60 * 24 * daysTTL);
		const status = 400;

		const dto = TestUtils.e2e.accountTests.DTOFactory({
			sessionId: 123,
			...optionalField,
		});

		const response = await request(E2Econtext.context.app.getHttpServer())
			.delete(`/session`)
			.send(dto)
			.expect(status)
			.set('Cookie', cookie);

		expect(response.body).toEqual({
			message: expect.any(String),
			statusCode: status,
		});

		const currentRedisRecord = await E2Econtext.context.redisService
			.getClient()
			.get(sessionData.sessionId);
		expect(currentRedisRecord).not.toBeNull();

		TestUtils.e2e.expect.logger.warn();
	});

	it.each(optionalFieldsCases)('SessionOwner Guard Test', async optionalField => {
		const loadData: DTO.SessionRedisDataDto = {
			sessionKey: E2Econtext.context.cryptoWrapper.getHashedToken(sessionData.sessionKey),
			userId: 1,
		};
		await E2Econtext.context.redisService
			.getClient()
			.set(sessionData.sessionId, JSON.stringify(loadData), 'EX', 60 * 60 * 24 * daysTTL);
		const status = 403;

		const dto = TestUtils.e2e.accountTests.DTOFactory({
			sessionId: 'other-id',
			...optionalField,
		});

		const response = await request(E2Econtext.context.app.getHttpServer())
			.delete(`/session`)
			.send(dto)
			.expect(status)
			.set('Cookie', cookie);

		expect(response.body).toEqual({
			message: expect.any(String),
			statusCode: status,
		});

		const currentRedisRecord = await E2Econtext.context.redisService
			.getClient()
			.get(sessionData.sessionId);
		expect(currentRedisRecord).not.toBeNull();

		TestUtils.e2e.expect.logger.warn();
	});

	it.each(optionalFieldsCases)('Session Guard Test', async optionalField => {
		const loadData: DTO.SessionRedisDataDto = {
			sessionKey: E2Econtext.context.cryptoWrapper.getHashedToken(sessionData.sessionKey),
			userId: 1,
		};
		await E2Econtext.context.redisService
			.getClient()
			.set(sessionData.sessionId, JSON.stringify(loadData), 'EX', 60 * 60 * 24 * daysTTL);
		const status = 403;

		const dto = TestUtils.e2e.accountTests.DTOFactory({
			sessionId: sessionData.sessionId,
			...optionalField,
		});

		const response = await request(E2Econtext.context.app.getHttpServer())
			.delete(`/session`)
			.send(dto)
			.expect(status)
			.set('Cookie', badCookie);

		expect(response.body).toEqual({
			message: expect.any(String),
			statusCode: status,
		});

		const currentRedisRecord = await E2Econtext.context.redisService
			.getClient()
			.get(sessionData.sessionId);
		expect(currentRedisRecord).not.toBeNull();

		TestUtils.e2e.expect.logger.warn();
	});
});
