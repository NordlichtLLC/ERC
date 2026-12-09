import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Redis } from 'ioredis';
import type { Redis as RedisClient } from 'ioredis';

@Injectable()
export class RedisService implements OnModuleDestroy {
    private readonly client: RedisClient;

    constructor(configService: ConfigService) {
        const password = configService.getOrThrow<string>('DB_REDIS_PASSWORD');

        this.client = new Redis({
            host: 'localhost',
            port: 6379,
            password,
        });
    }

    getClient(): RedisClient {
        return this.client;
    }

    async onModuleDestroy(): Promise<void> {
        await this.client.quit();
    }
}