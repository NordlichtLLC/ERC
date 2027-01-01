import { Module } from '@nestjs/common';
import { AppController } from './app.controller.ts';
import { AppService } from './app.service.ts';
import { SequelizeModule } from '@nestjs/sequelize';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { FinancialMessagesModule } from './modules/financial-messages/financial-messages.module.ts';
import { RouterModule } from '@nestjs/core';
import { RedisModule } from './common/redis/redis.module.ts';
import { MailModule } from './common/mail/mail.module.ts';
import { AccountModule } from './modules/accounts/account.module.ts';
import { CryptoWrapperModule } from './common/cryptoWrapper/cryptoWrapper.module.ts';
import { resolve } from 'node:path';
import { AuthenticationModule } from './modules/authentication/authentication.module.ts';
import { AuthorizationModule } from './modules/authorization/authorization.module.ts';

@Module({
	imports: [
		ConfigModule.forRoot({
			isGlobal: true,
			envFilePath: resolve(process.cwd(), process.env.ENV_FILE ?? '../.env'),
		}),
		SequelizeModule.forRootAsync({
			inject: [ConfigService],
			useFactory: (config: ConfigService) => ({
				dialect: 'mysql',
				host: config.getOrThrow<string>('DB_MYSQL_HOST'),
				port: Number(config.getOrThrow<string>('DB_MYSQL_PORT')),
				username: config.getOrThrow<string>('DB_MYSQL_APP_USER_NAME'),
				password: config.getOrThrow<string>('DB_MYSQL_APP_USER_PASSWORD'),
				database: config.getOrThrow<string>('DB_MYSQL_NAME'),
				autoLoadModels: true,
				logging: false,
				dialectOptions: {
					ssl: false,
					allowPublicKeyRetrieval: true,
				},
				synchronize: true,
			}),
		}),
		RouterModule.register([
			{
				path: 'financial-messages',
				module: FinancialMessagesModule,
			},
			{
				path: 'authorization',
				module: AuthorizationModule,
			}
		]),
		AuthorizationModule,
		FinancialMessagesModule,
		AccountModule,
		RedisModule,
		MailModule,
		CryptoWrapperModule,
		AuthenticationModule,
	],
	controllers: [AppController],
	providers: [AppService],
})
export class AppModule {}
