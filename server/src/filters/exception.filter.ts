import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus } from '@nestjs/common';
import { logger } from '../utils/logger.ts';
import type { Request, Response } from 'express';

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
	catch(exception: unknown, host: ArgumentsHost) {
		const ctx = host.switchToHttp();

		const request = ctx.getRequest<Request>();
		const response = ctx.getResponse<Response>();

		let message = `Internal server error`;
		let status = HttpStatus.INTERNAL_SERVER_ERROR;

		if (exception instanceof HttpException) {
			status = exception.getStatus();
			message = exception.message;
		} else if (exception instanceof Error) {
			message = exception.message;
		}

		const logMsg = `${request.method} ${request.url} (${status}) - ${message}`;

		const isServerError = status.valueOf() >= 500 && status.valueOf() < 600;

		if (isServerError) logger.error(logMsg);
		else logger.warn(logMsg);

		response.status(status).json({
			statusCode: status,
			message,
		});
	}
}
