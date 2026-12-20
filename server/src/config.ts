import type { INestApplication } from '@nestjs/common';
import { ValidationPipe } from './pipes/validation.pipe.ts';
import { HttpExceptionFilter } from './filters/exception.filter.ts';
import { LoggingInterceptor } from './interceptors/logging.interceptor.ts';
import cookieParser from 'cookie-parser';

export function configureApp(app: INestApplication): void {
	app.use(cookieParser());

	app.useGlobalPipes(new ValidationPipe());
	app.useGlobalFilters(new HttpExceptionFilter());
	app.useGlobalInterceptors(new LoggingInterceptor());
}
