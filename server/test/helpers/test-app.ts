import { Test } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';

import { AppModule } from '../../src/app.module.ts';
import { configureApp } from '../../src/config.ts';

export class TestApp {
	static async start(): Promise<INestApplication> {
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
