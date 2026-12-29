import { describe, it, expect } from '@jest/globals';

// import * as SessionTypes from '../../../src/modules/authentication/types/session.types.ts';
import * as DTO from '../../../src/modules/authentication/dto/session.dto.ts';
import { TestUtils } from '../../../src/utils/testUtils.ts';
import { useE2ETestContext } from '../../helpers/hooks.ts';
import { CookieUtils } from '../../../src/utils/cookieUtils.ts';

import request from 'supertest';
import { HttpException, HttpStatus } from '@nestjs/common';

describe('POST /', () => {
	const E2Econtext = useE2ETestContext();

	const optionalFieldsCases = [{ statusCode: true }, { statusCode: false }, {}];

	const generalData = {
		email: 'test@example.com',
		password: 'Test password',
	};

	it.each(optionalFieldsCases)('Interceptor Success Test', async optionalField => {
		const accountAttrs = TestUtils.e2e.accountTests.dataFactory({
			email: generalData.email,
			password: await E2Econtext.context.cryptoWrapper.getBcryptHash(
				generalData.password,
				12,
			),
		});
		const modelInstance = await E2Econtext.context.accountsRepository.create(accountAttrs);
		const status = 201;

		const dto = TestUtils.e2e.accountTests.DTOFactory({
			...generalData,
			...optionalField,
		});

		const response = await request(E2Econtext.context.app.getHttpServer())
			.post(`/session`)
			.send(dto)
			.expect(status);

		expect(response.body).toEqual({
			context: expect.any(String),
			...(dto.statusCode !== false && { statusCode: status }),
		});

		const cookies = response.headers['set-cookie'];
		if (!cookies)
			throw new HttpException('Cookie header undefined', HttpStatus.INTERNAL_SERVER_ERROR);

		const extractedCookie = CookieUtils.extract(cookies, 'session');
		if (!extractedCookie)
			throw new HttpException('Session cookie undefined', HttpStatus.INTERNAL_SERVER_ERROR);

		const handledSession = await CookieUtils.handle(extractedCookie, DTO.CookieSessionDataDto);
		if (!handledSession)
			throw new HttpException(
				'Session data in cookies was not validated',
				HttpStatus.INTERNAL_SERVER_ERROR,
			);

		const attrCheckResult = CookieUtils.hasAttributes(cookies, 'session', [
			'HttpOnly',
			'SameSite=Lax',
			'Path=/',
			`Max-Age=${30 * 24 * 60 * 60}`,
		]);
		if (!attrCheckResult)
			throw new HttpException(
				'Session cookies attributes check is not passed',
				HttpStatus.INTERNAL_SERVER_ERROR,
			);

		const secureCheckResult = CookieUtils.hasAttributes(cookies, 'session', ['Secure']);
		if (process.env.APP_CONFIG_TYPE === 'production' && !secureCheckResult)
			throw new HttpException(
				'Session cookies attributes check is not passed',
				HttpStatus.INTERNAL_SERVER_ERROR,
			);

		const redisRecord = await E2Econtext.context.redisService
			.getClient()
			.get(handledSession.sessionId);
		const parsedRedisRecord: unknown = JSON.parse(redisRecord ?? '');

		expect(parsedRedisRecord).toEqual({
			sessionKey: E2Econtext.context.cryptoWrapper.getHashedToken(handledSession.sessionKey),
			userId: modelInstance.id,
		});

		TestUtils.e2e.expect.logger.info();
	});

	it.each(optionalFieldsCases)('Exception Filter Test', async optionalField => {
		const accountAttrs = TestUtils.e2e.accountTests.dataFactory({
			email: 'bad email',
			password: await E2Econtext.context.cryptoWrapper.getBcryptHash(
				generalData.password,
				12,
			),
		});
		await E2Econtext.context.accountsRepository.create(accountAttrs);
		const status = 404;

		const dto = TestUtils.e2e.accountTests.DTOFactory({
			...generalData,
			...optionalField,
		});

		const response = await request(E2Econtext.context.app.getHttpServer())
			.post(`/session`)
			.send(dto)
			.expect(status);

		expect(response.body).toEqual({
			message: expect.any(String),
			statusCode: status,
		});

		TestUtils.e2e.expect.logger.warn();
	});

	it.each(optionalFieldsCases)('Validation Pipe Test', async optionalField => {
		const accountAttrs = TestUtils.e2e.accountTests.dataFactory({
			email: 'bad email',
			password: await E2Econtext.context.cryptoWrapper.getBcryptHash(
				generalData.password,
				12,
			),
		});
		await E2Econtext.context.accountsRepository.create(accountAttrs);
		const status = 400;

		const dto = TestUtils.e2e.accountTests.DTOFactory({
			...generalData,
			...optionalField,
			email: 123,
		});

		const response = await request(E2Econtext.context.app.getHttpServer())
			.post(`/session`)
			.send(dto)
			.expect(status);

		expect(response.body).toEqual({
			message: expect.any(String),
			statusCode: status,
		});

		TestUtils.e2e.expect.logger.warn();
	});
});
