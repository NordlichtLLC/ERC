import { describe, it, expect, beforeAll, afterAll, afterEach, jest } from '@jest/globals';
import { HttpException, HttpStatus, type INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { Server } from 'node:http';

import { TestApp } from '../../helpers/test-app.ts';

import { TestUtils } from '../../../src/utils/testUtils.ts';
import { AccountsRepository } from '../../../src/modules/accounts/repositories/account.repository.ts';
import * as AccountTypes from '../../../src/modules/accounts/types/account.types.ts';
import { logger } from '../../../src/utils/logger.ts';

const loggerInfoSpy = jest.spyOn(logger, 'info');

// Для тестов с неудачным исходом
// const loggerErrorSpy = jest.spyOn(logger, 'error');
// const loggerWarnSpy = jest.spyOn(logger, 'warn');

describe('AccountsController (E2E)', () => {
	let app: INestApplication<Server> | undefined;
	let accountsRepository: AccountsRepository;

	const getApp = (): INestApplication<Server> => {
		if (!app)
			throw new HttpException(
				'E2E Test: App is not initialized',
				HttpStatus.INTERNAL_SERVER_ERROR,
			);
		return app;
	};

	beforeAll(async () => {
		app = await TestApp.start();

		accountsRepository = app.get(AccountsRepository);
	});

	afterEach(() => {
		expect(loggerInfoSpy).toHaveBeenCalledWith(
			expect.stringMatching(/^[A-Z]+ .* \(\d{3}\) - .* \(\d+ms\)$/),
		);

		loggerInfoSpy.mockClear();
	});

	afterAll(async () => {
		loggerInfoSpy.mockRestore();
		await TestApp.stop(getApp());
	});

	describe('PUT /accounts/info', () => {
		it('PUT /accounts/info should update account info', async () => {
			const oldInfo = {
				accountType: AccountTypes.AccountType.CUSTOMER,
				birthDate: '2008-04-01',
				name: 'Test name',
			};

			const optionalFields = {
				statusCode: true,
			};

			const accountAttrs = TestUtils.e2e.accountTests.dataFactory(oldInfo);
			const modelInstance = await accountsRepository.create(accountAttrs);

			const futureInfo = {
				accountType: AccountTypes.AccountType.EMPLOYEE,
				birthDate: '2007-04-01',
				name: 'Updated test name',
			};

			const dto = { ...futureInfo, accountId: modelInstance.id };

			const response = await request(getApp().getHttpServer())
				.put(`/account/info`)
				.send(dto)
				.expect(200);

			expect(response.body).toEqual(
				expect.objectContaining({
					context: expect.any(String),
					...(optionalFields.statusCode && { statusCode: 200 }),
				}),
			);

			const updatedAccount = await accountsRepository.getByPk(modelInstance.id);

			expect(updatedAccount).toEqual(
				expect.objectContaining({
					type: futureInfo.accountType,
					birthDate: futureInfo.birthDate,
					name: futureInfo.name,
				}),
			);
		});
	});
});
