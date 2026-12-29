import { describe, it, expect, jest } from '@jest/globals';

import { TestUtils } from '../../../src/utils/testUtils.ts';
import { useE2ETestContext } from '../../helpers/hooks.ts';
import type * as DTO from '../../../src/modules/accounts/dto/account.dto.ts';

import request from 'supertest';

describe('PATCH changePasswordSession/confirm', () => {
	const E2Econtext = useE2ETestContext();

	const optionalFieldsCases = [{ statusCode: true }, { statusCode: false }, {}];

	const data = {
		newPassword: 'Test new password',
		changingPasswordToken: 'Test Token',
	};

	const accountId = 1;
	const minutesTTL = 30;

	it.each(optionalFieldsCases)('Interceptor Success Test', async optionalFields => {
		const accountAttrs = TestUtils.e2e.accountTests.dataFactory();
		const modelInstance = await E2Econtext.context.accountsRepository.create(accountAttrs);

		const passwordChangeId = `password-changing:${modelInstance.id}:test`;

		const passwordChangingData: DTO.PasswordChangingRedisDto = {
			accountId,
			id: passwordChangeId,
			token: E2Econtext.context.cryptoWrapper.getHashedToken(data.changingPasswordToken),
		};

		jest.spyOn(E2Econtext.context.cryptoWrapper, 'getBcryptHash').mockResolvedValueOnce(
			data.newPassword,
		);

		await E2Econtext.context.redisService
			.getClient()
			.set(passwordChangeId, JSON.stringify(passwordChangingData), 'EX', minutesTTL * 60);

		const dto = TestUtils.e2e.accountTests.DTOFactory({
			...optionalFields,
			...data,
			changingPasswordId: passwordChangeId,
		});
		const status = 200;

		const response = await request(E2Econtext.context.app.getHttpServer())
			.patch(`/account/changePasswordSession/confirm`)
			.send(dto)
			.expect(status);

		expect(response.body).toEqual({
			context: expect.any(String),
			...(dto.statusCode !== false && { statusCode: status }),
		});

		const redisRecord = await E2Econtext.context.redisService.getClient().get(passwordChangeId);

		expect(redisRecord).toBeNull();

		const currentAccount = await E2Econtext.context.accountsRepository.getByPk(
			modelInstance.id,
		);

		expect(currentAccount).toEqual(
			expect.objectContaining({
				password: dto.newPassword,
			}),
		);

		TestUtils.e2e.accountTests.expect.logger.info();
	});

	it.each(optionalFieldsCases)('Exception Filter Test', async optionalFields => {
		const accountAttrs = TestUtils.e2e.accountTests.dataFactory();
		const modelInstance = await E2Econtext.context.accountsRepository.create(accountAttrs);

		const passwordChangeId = `password-changing:${modelInstance.id}:test`;

		const passwordChangingData: DTO.PasswordChangingRedisDto = {
			accountId,
			id: passwordChangeId,
			token: E2Econtext.context.cryptoWrapper.getHashedToken(data.changingPasswordToken),
		};

		jest.spyOn(E2Econtext.context.cryptoWrapper, 'getBcryptHash').mockResolvedValueOnce(
			data.newPassword,
		);

		await E2Econtext.context.redisService
			.getClient()
			.set(passwordChangeId, JSON.stringify(passwordChangingData), 'EX', minutesTTL * 60);

		const dto = TestUtils.e2e.accountTests.DTOFactory({
			...optionalFields,
			...data,
			changingPasswordId: 'wrong',
		});
		const status = 404;

		const response = await request(E2Econtext.context.app.getHttpServer())
			.patch(`/account/changePasswordSession/confirm`)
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

		const response = await request(E2Econtext.context.app.getHttpServer())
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
