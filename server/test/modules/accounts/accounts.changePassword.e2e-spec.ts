import { describe, it, expect, jest } from '@jest/globals';

import { TestUtils } from '../../../src/utils/testUtils.ts';
import { useE2ETestContext } from '../../helpers/hooks.ts';

import request from 'supertest';

describe('PATCH /setPassword', () => {
	const E2Econtext = useE2ETestContext();

	const optionalFieldsCases = [{ statusCode: true }, { statusCode: false }, {}];

	const oldPassword = 'Test old password';
	const newPassword = 'Test new password';

	it.each(optionalFieldsCases)('Interceptor Success Test', async optionalFields => {
		const accountAttrs = TestUtils.e2e.accountTests.dataFactory({ password: oldPassword });
		const modelInstance = await E2Econtext.context.accountsRepository.create(accountAttrs);

		const dto = TestUtils.e2e.accountTests.DTOFactory({
			...optionalFields,
			newPassword,
			accountId: modelInstance.id,
		});
		const status = 200;

		jest.spyOn(E2Econtext.context.cryptoWrapper, 'getBcryptHash').mockResolvedValueOnce(
			newPassword,
		);

		const response = await request(E2Econtext.context.app.getHttpServer())
			.patch(`/account/setPassword`)
			.send(dto)
			.expect(status);

		expect(response.body).toEqual({
			context: expect.any(String),
			...(dto.statusCode !== false && { statusCode: status }),
		});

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
		const accountAttrs = TestUtils.e2e.accountTests.dataFactory({ password: oldPassword });
		const modelInstance = await E2Econtext.context.accountsRepository.create(accountAttrs);

		const dto = TestUtils.e2e.accountTests.DTOFactory({
			...optionalFields,
			newPassword,
			accountId: modelInstance.id + 99999,
		});
		const status = 404;

		jest.spyOn(E2Econtext.context.cryptoWrapper, 'getBcryptHash').mockResolvedValueOnce(
			newPassword,
		);

		const response = await request(E2Econtext.context.app.getHttpServer())
			.patch(`/account/setPassword`)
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
				password: oldPassword,
			}),
		);

		TestUtils.e2e.accountTests.expect.logger.warn();
	});

	it.each(optionalFieldsCases)('Validation Pipe Test', async optionalFields => {
		const dto = TestUtils.e2e.accountTests.DTOFactory({
			...optionalFields,
			newPassword: 123,
			accountId: 'bad id',
		});
		const status = 400;

		const response = await request(E2Econtext.context.app.getHttpServer())
			.patch(`/account/setPassword`)
			.send(dto)
			.expect(status);

		expect(response.body).toEqual({
			message: expect.any(String),
			statusCode: status,
		});

		TestUtils.e2e.accountTests.expect.logger.warn();
	});
});
