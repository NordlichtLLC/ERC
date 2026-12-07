import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.ts';
import { ValidationPipe } from './pipes/validation.pipe.ts';
import { HttpExceptionFilter } from './filters/exception.filter.ts';
import { LoggingInterceptor } from './interceptors/logging.interceptor.ts';
import cookieParser from 'cookie-parser';

async function bootstrap() {
	const app = await NestFactory.create(AppModule);

	app.use(cookieParser());

	app.useGlobalPipes(new ValidationPipe());
	app.useGlobalFilters(new HttpExceptionFilter());
	app.useGlobalInterceptors(new LoggingInterceptor());

	await app.listen(process.env.PORT ?? 3000);
}

await bootstrap();
