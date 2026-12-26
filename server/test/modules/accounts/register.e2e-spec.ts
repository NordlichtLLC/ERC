import { describe, it, expect } from '@jest/globals';

import { TestUtils } from '../../../src/utils/testUtils.ts';
import { useE2ETestContext } from '../../helpers/hooks.ts';
import type * as DTO from '../../../src/modules/accounts/dto/account.dto.ts';
import * as AccountTypes from '../../../src/modules/accounts/types/account.types.ts';

import request from 'supertest';

describe('POST register', () => {
	const E2Econtext = useE2ETestContext();

	const optionalFieldsCases = TestUtils.e2e.accountTests.getAllOptionsCases({
		statusCode: [true, false, undefined],
		meta: [true, false, undefined],
	});

	const data = {
		emailConfirmId: 'email-confirmation:test@example.com:1',
		emailConfirmToken: 'Test Token',
	};

	const badData = {
		emailConfirmId: 1,
		emailConfirmToken: 123,
	};

	const accountData = {
		email: 'test@example.com',
		name: 'Test name',
		password: 'Test password',
		birthDate: '2008-01-04',
		type: AccountTypes.AccountType.CUSTOMER,
	};

	const minutesTTL = 30;

	it.each(optionalFieldsCases)('Interceptor Success Test', async optionalFields => {
		const dto = TestUtils.e2e.accountTests.DTOFactory({
			...optionalFields,
			...data,
		});
		const status = 201;

		const registerRedisData: DTO.EmailConfirmationRedisDto = {
			accountData,
			id: data.emailConfirmId,
			token: E2Econtext.context.cryptoWrapper.getHashedToken(data.emailConfirmToken),
		};

		await E2Econtext.context.redisService
			.getClient()
			.set(data.emailConfirmId, JSON.stringify(registerRedisData), 'EX', minutesTTL * 60);

		const response = await request(E2Econtext.context.app.getHttpServer())
			.post(`/account/register`)
			.send(dto)
			.expect(status);

		const createdAccount = await E2Econtext.context.accountsRepository.getByEmail(
			accountData.email,
		);

		expect(createdAccount).not.toBeNull();

		expect(response.body).toEqual({
			context: expect.any(String),
			...(dto.statusCode !== false && { statusCode: status }),
			...(dto.meta !== false && {
				meta: {
					newObject: {
						id: expect.any(Number),
						email: accountData.email,
						name: accountData.name,
						birthDate: accountData.birthDate,
						type: accountData.type,
						isBlocked: false,
						createdAt: expect.any(String),
						updatedAt: expect.any(String),
						password: accountData.password,
					},
				},
			}),
		});

		TestUtils.e2e.accountTests.expect.logger.info();
	});

	it.each(optionalFieldsCases)('Exception Filter Test', async optionalFields => {
		const dto = TestUtils.e2e.accountTests.DTOFactory({
			...optionalFields,
			...data,
			emailConfirmId: 'test fake id',
		});
		const status = 400;

		const response = await request(E2Econtext.context.app.getHttpServer())
			.post(`/account/register`)
			.send(dto)
			.expect(status);

		const createdAccount = await E2Econtext.context.accountsRepository.getByEmail(
			accountData.email,
		);

		expect(createdAccount).toBeNull();

		expect(response.body).toEqual({
			message: expect.any(String),
			statusCode: status,
		});

		TestUtils.e2e.accountTests.expect.logger.warn();
	});

	it.each(optionalFieldsCases)('Validation Pipe Test', async optionalFields => {
		const dto = TestUtils.e2e.accountTests.DTOFactory({
			...optionalFields,
			...badData,
		});
		const status = 400;

		const response = await request(E2Econtext.context.app.getHttpServer())
			.post(`/account/register`)
			.send(dto)
			.expect(status);

		const createdAccount = await E2Econtext.context.accountsRepository.getByEmail(
			accountData.email,
		);

		expect(createdAccount).toBeNull();

		expect(response.body).toEqual({
			message: expect.any(String),
			statusCode: status,
		});

		TestUtils.e2e.accountTests.expect.logger.warn();
	});
});
