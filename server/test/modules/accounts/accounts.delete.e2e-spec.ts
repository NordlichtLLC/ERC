import { describe, it, expect } from '@jest/globals';

import { TestUtils } from '../../../src/utils/testUtils.ts';
import { useE2ETestContext } from '../../helpers/hooks.ts';

import request from 'supertest';

describe('DELETE /:subjectId', () => {
	const E2Econtext = useE2ETestContext();

	const optionalFieldsCases = [{ statusCode: true }, { statusCode: false }];

	it.each(optionalFieldsCases)('Interceptor Success Test', async optionalFieldsCase => {
		const subjectAccountAttrs = TestUtils.e2e.accountTests.dataFactory();
		const subjectModelInstance =
			await E2Econtext.context.accountsRepository.create(subjectAccountAttrs);

		const executerAccountAttrs = TestUtils.e2e.accountTests.dataFactory();
		const executerModelInstance =
			await E2Econtext.context.accountsRepository.create(executerAccountAttrs);

		const paramDto = TestUtils.e2e.accountTests.DTOFactory({
			subjectId: subjectModelInstance.id,
		});
		const bodyDto = TestUtils.e2e.accountTests.DTOFactory({
			...optionalFieldsCase,
			executerId: executerModelInstance.id,
		});
		const status = 200;

		const response = await request(E2Econtext.context.app.getHttpServer())
			.delete(`/account/${paramDto.subjectId}`)
			.send(bodyDto)
			.expect(status);

		expect(response.body).toEqual({
			context: expect.any(String),
			...(bodyDto.statusCode !== false && { statusCode: status }),
		});

		const currentSubjectAccount = await E2Econtext.context.accountsRepository.getByPk(
			subjectModelInstance.id,
		);

		expect(currentSubjectAccount).toBeNull();

		TestUtils.e2e.accountTests.expect.logger.info();
	});

	it.each(optionalFieldsCases)('Exception Filter Test', async optionalFieldsCase => {
		const subjectAccountAttrs = TestUtils.e2e.accountTests.dataFactory();
		const subjectModelInstance =
			await E2Econtext.context.accountsRepository.create(subjectAccountAttrs);

		const executerAccountAttrs = TestUtils.e2e.accountTests.dataFactory();
		const executerModelInstance =
			await E2Econtext.context.accountsRepository.create(executerAccountAttrs);

		const paramDto = TestUtils.e2e.accountTests.DTOFactory({
			subjectId: subjectModelInstance.id + 99999,
		});
		const bodyDto = TestUtils.e2e.accountTests.DTOFactory({
			...optionalFieldsCase,
			executerId: executerModelInstance.id,
		});
		const status = 404;

		const response = await request(E2Econtext.context.app.getHttpServer())
			.delete(`/account/${paramDto.subjectId}`)
			.send(bodyDto)
			.expect(status);

		expect(response.body).toEqual({
			message: expect.any(String),
			statusCode: status,
		});

		const currentSubjectAccount = await E2Econtext.context.accountsRepository.getByPk(
			subjectModelInstance.id,
		);

		expect(currentSubjectAccount).not.toBeNull();

		TestUtils.e2e.accountTests.expect.logger.warn();
	});

	it.each(optionalFieldsCases)('Validation Pipe Test', async optionalFieldsCase => {
		const subjectAccountAttrs = TestUtils.e2e.accountTests.dataFactory();
		const subjectModelInstance =
			await E2Econtext.context.accountsRepository.create(subjectAccountAttrs);

		const executerAccountAttrs = TestUtils.e2e.accountTests.dataFactory();
		const executerModelInstance =
			await E2Econtext.context.accountsRepository.create(executerAccountAttrs);

		const paramDto = TestUtils.e2e.accountTests.DTOFactory({
			subjectId: 'one',
		});
		const bodyDto = TestUtils.e2e.accountTests.DTOFactory({
			...optionalFieldsCase,
			executerId: executerModelInstance.id,
		});
		const status = 400;

		const response = await request(E2Econtext.context.app.getHttpServer())
			.delete(`/account/${paramDto.subjectId}`)
			.send(bodyDto)
			.expect(status);

		expect(response.body).toEqual({
			message: expect.any(String),
			statusCode: status,
		});

		const currentSubjectAccount = await E2Econtext.context.accountsRepository.getByPk(
			subjectModelInstance.id,
		);

		expect(currentSubjectAccount).not.toBeNull();

		TestUtils.e2e.accountTests.expect.logger.warn();
	});
});
