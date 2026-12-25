import { beforeAll, beforeEach, afterEach, afterAll } from '@jest/globals';

import { TestDatabase } from './database.ts';
import { TestRedis } from './redis.ts';
import { TestApp, createTestContext } from './test-app.ts';
import { TestUtils } from '../../src/utils/testUtils.ts';

import type { TestContext } from './test-app.ts';

export function useE2ETestContext() {
	let context: TestContext;

	beforeAll(async () => {
		context = await createTestContext();
	});

	beforeEach(async () => {
		await TestDatabase.clearAccounts(context.app);
		await TestRedis.clear(context.app);
	});

	afterEach(() => {
		TestUtils.e2e.accountTests.clearLoggerSpies();
	});

	afterAll(async () => {
		TestUtils.e2e.accountTests.restoreLoggerSpies();
		await TestApp.stop(context.app);
	});

	return {
		get context() {
			return { ...context };
		},
	};
}
