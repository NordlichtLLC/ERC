import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Redis } from 'ioredis';
import type { Redis as RedisClient } from 'ioredis';

export enum Type {
	EMAIL_CONFIRM = 'email-confirmation',
	EMAIL_CHANGING = 'email-changing',
	PASSWORD_CHANGING = 'password-changing',
	SESSION = 'session',
}

@Injectable()
export class RedisService implements OnModuleDestroy {
	private readonly client: RedisClient;

	constructor(configService: ConfigService) {
		const password = configService.getOrThrow<string>('DB_REDIS_PASSWORD');
		const port = configService.getOrThrow<string>('DB_REDIS_PORT');
		const host = configService.getOrThrow<string>('DB_REDIS_HOST');
		const db = configService.getOrThrow<string>('DB_REDIS_NUM');

		this.client = new Redis({
			host,
			port: Number(port),
			password,
			db: Number(db),
		});
	}

	getClient(): RedisClient {
		return this.client;
	}

	async onModuleDestroy(): Promise<void> {
		await this.client.quit();
	}

	async findByKeys(type: Type, tag: string | number) {
		const prefix = `${type.valueOf()}:${tag}*`;

		return await this.getClient().keys(prefix);
	}
}
