import { describe, it, expect } from '@jest/globals';

import * as AccountTypes from '../../../src/modules/accounts/types/account.types.ts';
import { TestUtils } from '../../../src/utils/testUtils.ts';
import { useE2ETestContext } from '../../helpers/hooks.ts';

import request from 'supertest';

describe('PUT /info', () => {
	const E2Econtext = useE2ETestContext();

	const optionalFieldsCases = [{ statusCode: true }, { statusCode: false }, {}];

	const oldInfo = {
		accountType: AccountTypes.AccountType.CUSTOMER,
		birthDate: '2008-04-01',
		name: 'Test name',
	};

	const futureInfo = {
		accountType: AccountTypes.AccountType.EMPLOYEE,
		birthDate: '2007-04-01',
		name: 'Updated test name',
	};

	const badInfo = {
		accountType: 'Nothing',
		birthDate: 123,
		other: false,
	};

	it.each(optionalFieldsCases)('Interceptor Success Test', async optionalField => {
		const accountAttrs = TestUtils.e2e.accountTests.dataFactory(oldInfo);
		const modelInstance = await E2Econtext.context.accountsRepository.create(accountAttrs);
		const status = 200;

		const dto = TestUtils.e2e.accountTests.DTOFactory({
			...futureInfo,
			...optionalField,
			accountId: modelInstance.id,
		});

		const response = await request(E2Econtext.context.app.getHttpServer())
			.put(`/account/info`)
			.send(dto)
			.expect(status);

		expect(response.body).toEqual({
			context: expect.any(String),
			...(dto.statusCode !== false && { statusCode: status }),
		});

		const updatedAccount = await E2Econtext.context.accountsRepository.getByPk(
			modelInstance.id,
		);

		expect(updatedAccount).toEqual(
			expect.objectContaining({
				type: futureInfo.accountType,
				birthDate: futureInfo.birthDate,
				name: futureInfo.name,
			}),
		);

		TestUtils.e2e.accountTests.expect.logger.info();
	});

	it.each(optionalFieldsCases)('Exception Filter Test', async optionalField => {
		const accountAttrs = TestUtils.e2e.accountTests.dataFactory(oldInfo);
		const modelInstance = await E2Econtext.context.accountsRepository.create(accountAttrs);
		const status = 404;

		const dto = TestUtils.e2e.accountTests.DTOFactory({
			...futureInfo,
			...optionalField,
			accountId: modelInstance.id + 99999,
		});

		const response = await request(E2Econtext.context.app.getHttpServer())
			.put(`/account/info`)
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
				type: oldInfo.accountType,
				birthDate: oldInfo.birthDate,
				name: oldInfo.name,
			}),
		);

		TestUtils.e2e.accountTests.expect.logger.warn();
	});

	it.each(optionalFieldsCases)('Validation Pipe Test', async optionalField => {
		const accountAttrs = TestUtils.e2e.accountTests.dataFactory(oldInfo);
		const modelInstance = await E2Econtext.context.accountsRepository.create(accountAttrs);
		const status = 400;

		const dto = TestUtils.e2e.accountTests.DTOFactory({
			...badInfo,
			...optionalField,
			accountId: modelInstance.id,
		});

		const response = await request(E2Econtext.context.app.getHttpServer())
			.put(`/account/info`)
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
				type: oldInfo.accountType,
				birthDate: oldInfo.birthDate,
				name: oldInfo.name,
			}),
		);

		TestUtils.e2e.accountTests.expect.logger.warn();
	});
});
