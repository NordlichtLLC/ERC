import { describe, it, afterAll, beforeAll, beforeEach } from '@jest/globals';
import { HttpException, HttpStatus, type INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { Server } from 'node:http';
import { configureApp } from '../src/config.ts';
import { TestApp } from './helpers/test-app.ts';
import { TestDatabase } from './helpers/database.ts';
import { TestRedis } from './helpers/redis.ts';
import { TestUtils } from '../src/utils/testUtils.ts';

describe('App E2E', () => {
	let app: INestApplication<Server> | undefined;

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

		configureApp(app);
		await app.init();
	});

	beforeEach(async () => {
		await TestDatabase.clearAccounts(getApp());
		await TestRedis.clear(getApp());
	});

	afterAll(async () => {
		await TestApp.stop(getApp());
	});

	it('should return 200', async () => {
		await request(getApp().getHttpServer()).get('/').expect(200);
		TestUtils.e2e.accountTests.expect.logger.info();
	});

	it('should return 500', async () => {
		await request(getApp().getHttpServer()).get('/test/error').expect(500);
		TestUtils.e2e.accountTests.expect.logger.error();
	});
});
