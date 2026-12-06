import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { Observable, tap } from 'rxjs';
import { logger } from '../utils/logger.ts';
import { Request, Response } from 'express';

function getMetaContext(data: unknown): string | undefined {
	if (
		typeof data === 'object' &&
		data !== null &&
		'meta' in data &&
		typeof data.meta === 'object' &&
		data.meta !== null &&
		'context' in data.meta &&
		typeof data.meta.context === 'string'
	) {
		return data.meta.context;
	}

	return undefined;
}

@Injectable()
export class LoggingInterceptor implements NestInterceptor<unknown, unknown> {
	intercept(
		context: ExecutionContext,
		next: CallHandler<unknown>,
	): Observable<unknown> | Promise<Observable<unknown>> {
		const request = context.switchToHttp().getRequest<Request>();
		const response = context.switchToHttp().getResponse<Response>();

		const start = Date.now();

		return next.handle().pipe(
			tap((data: unknown) => {
				const duration = Date.now() - start;
				const metaContext = getMetaContext(data) ?? 'No context';

				logger.info(
					`${request.method} ${request.url} (${response.statusCode}) - ${metaContext} (${duration}ms)`,
				);
			}),
		);
	}
}
