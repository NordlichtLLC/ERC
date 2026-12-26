import { Test } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';

import { AppModule } from '../../src/app.module.ts';
import { configureApp } from '../../src/config.ts';

import type { Server } from 'node:http';

import { AccountsRepository } from '../../src/modules/accounts/repositories/account.repository.ts';
import { RedisService } from '../../src/common/redis/redis.service.ts';
import { CryptoWrapperService } from '../../src/common/cryptoWrapper/cryptoWrapper.service.ts';

export class TestApp {
	static async start(): Promise<INestApplication<Server>> {
		const moduleFixture = await Test.createTestingModule({
			imports: [AppModule],
		}).compile();

		const app = moduleFixture.createNestApplication();

		configureApp(app);

		await app.init();

		return app;
	}

	static async stop(app: INestApplication): Promise<void> {
		await app.close();
	}
}

export interface TestContext {
	app: INestApplication<Server>;
	accountsRepository: AccountsRepository;
	redisService: RedisService;
	cryptoWrapper: CryptoWrapperService;
}

export async function createTestContext(): Promise<TestContext> {
	const app = await TestApp.start();

	return {
		app,
		accountsRepository: app.get(AccountsRepository),
		redisService: app.get(RedisService),
		cryptoWrapper: app.get(CryptoWrapperService),
	};
}
