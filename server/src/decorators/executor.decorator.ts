import { createParamDecorator } from '@nestjs/common';
import type { ExecutionContext } from '@nestjs/common';
import type { Request } from 'express';

export const Executor = createParamDecorator(
	(_data: unknown, context: ExecutionContext): number => {
		const request = context.switchToHttp().getRequest<Request>();

		return request.executorId;
	},
);
