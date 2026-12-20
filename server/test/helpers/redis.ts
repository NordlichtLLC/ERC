import type { INestApplication } from '@nestjs/common';

import { RedisService } from '../../src/common/redis/redis.service.ts';

export class TestRedis {
	static async clear(app: INestApplication): Promise<void> {
		const redisService = app.get(RedisService);
		const client = redisService.getClient();

		if (client.options.db !== 1) throw new Error('Refusing to clear non-test Redis database');

		await client.flushdb();
	}
}
