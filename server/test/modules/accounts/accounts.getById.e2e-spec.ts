import { describe, it, expect } from '@jest/globals';

import { TestUtils } from '../../../src/utils/testUtils.ts';
import { useE2ETestContext } from '../../helpers/hooks.ts';

import request from 'supertest';
import { getPrivacyInfoByPolicy } from '../../../src/utils/hiddenInfoFactory.ts';

import type * as AccountTypes from '../../../src/modules/accounts/types/account.types.ts';

describe('GET /byId/:infoType/:subjectId', () => {
	const E2Econtext = useE2ETestContext();

	interface optionalFieldsCasesType {
		statusCode?: boolean;
		infoType: AccountTypes.InfoType;
	}

	const optionalFieldsCases: optionalFieldsCasesType[] = TestUtils.getAllOptionsCases({
		statusCode: [true, false, undefined],
		infoType: ['public', 'private', 'full', 'admin'],
	}) as unknown as optionalFieldsCasesType[];

	it.each(optionalFieldsCases)('Interceptor Success Test', async optionalFieldsCase => {
		const subjectAccountAttrs = TestUtils.e2e.accountTests.dataFactory();
		const subjectModelInstance =
			await E2Econtext.context.accountsRepository.create(subjectAccountAttrs);

		const executerAccountAttrs = TestUtils.e2e.accountTests.dataFactory();
		const executerModelInstance =
			await E2Econtext.context.accountsRepository.create(executerAccountAttrs);

		const paramDto = TestUtils.e2e.accountTests.DTOFactory({
			infoType: optionalFieldsCase.infoType,
			subjectId: subjectModelInstance.id,
		});
		const queryDto = TestUtils.e2e.accountTests.DTOFactory({
			statusCode: optionalFieldsCase.statusCode,
		});
		const status = 200;

		const response = await request(E2Econtext.context.app.getHttpServer())
			.get(`/account/byId/${paramDto.infoType}/${paramDto.subjectId}`)
			.query(queryDto)
			.set('Cookie', `executerId=${executerModelInstance.id}`)
			.expect(status);

		const hiddenInfo = getPrivacyInfoByPolicy(paramDto.infoType);

		expect(response.body).toEqual({
			context: expect.any(String),
			container: {
				email: subjectModelInstance.email,
				name: subjectModelInstance.name,
				birthDate: subjectModelInstance.birthDate,
				type: subjectModelInstance.type,
				id: subjectModelInstance.id,
				...(hiddenInfo.password && { password: subjectModelInstance.password }),
				...(hiddenInfo.isBlocked && { isBlocked: subjectModelInstance.isBlocked }),
			},
			...(queryDto.statusCode !== false && { statusCode: status }),
		});

		const currentSubjectAccount = await E2Econtext.context.accountsRepository.getByPk(
			subjectModelInstance.id,
		);

		expect(currentSubjectAccount?.toJSON()).toEqual({
			...subjectModelInstance.toJSON(),
			createdAt: expect.any(Date),
			updatedAt: expect.any(Date),
		});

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
			infoType: optionalFieldsCase.infoType,
			subjectId: subjectModelInstance.id + 99999,
		});
		const queryDto = TestUtils.e2e.accountTests.DTOFactory({
			statusCode: optionalFieldsCase.statusCode,
		});
		const status = 404;

		const response = await request(E2Econtext.context.app.getHttpServer())
			.get(`/account/byId/${paramDto.infoType}/${paramDto.subjectId}`)
			.query(queryDto)
			.set('Cookie', `executerId=${executerModelInstance.id}`)
			.expect(status);

		expect(response.body).toEqual({
			message: expect.any(String),
			statusCode: status,
		});

		const currentSubjectAccount = await E2Econtext.context.accountsRepository.getByPk(
			subjectModelInstance.id,
		);

		expect(currentSubjectAccount?.toJSON()).toEqual({
			...subjectModelInstance.toJSON(),
			createdAt: expect.any(Date),
			updatedAt: expect.any(Date),
		});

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
			infoType: optionalFieldsCase.infoType,
			subjectId: 'one',
		});
		const queryDto = TestUtils.e2e.accountTests.DTOFactory({
			statusCode: optionalFieldsCase.statusCode,
		});
		const status = 400;

		const response = await request(E2Econtext.context.app.getHttpServer())
			.get(`/account/byId/${paramDto.infoType}/${paramDto.subjectId}`)
			.query(queryDto)
			.set('Cookie', `executerId=${executerModelInstance.id}`)
			.expect(status);

		expect(response.body).toEqual({
			message: expect.any(String),
			statusCode: status,
		});

		const currentSubjectAccount = await E2Econtext.context.accountsRepository.getByPk(
			subjectModelInstance.id,
		);

		expect(currentSubjectAccount?.toJSON()).toEqual({
			...subjectModelInstance.toJSON(),
			createdAt: expect.any(Date),
			updatedAt: expect.any(Date),
		});

		TestUtils.e2e.accountTests.expect.logger.warn();
	});
});
