import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Redis } from 'ioredis';
import type { Redis as RedisClient } from 'ioredis';

@Injectable()
export class RedisService implements OnModuleDestroy {
	private readonly env = process.env;

	private readonly client: RedisClient;

	constructor(configService: ConfigService) {
		this.client = new Redis(
			configService.getOrThrow<string>(
				`redis://:${this.env.DB_REDIS_PASSWORD}@localhost:6379`,
			),
		);
	}

	getClient(): RedisClient {
		return this.client;
	}

	async onModuleDestroy(): Promise<void> {
		await this.client.quit();
	}
}
