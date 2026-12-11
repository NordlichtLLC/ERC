import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Redis } from 'ioredis';
import type { Redis as RedisClient } from 'ioredis';

export enum Type {
    EMAIL_CONFIRM = 'email-confirmation',
    EMAIL_CHANGING = 'email-changing',
    PASSWORD_CHANGING = 'password-changing'
}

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

    async findByKeys(type: Type, tag: string | number) {
        const prefix = `${type.valueOf()}:${tag}*`;

        return await this.getClient().keys(prefix);
    }
}