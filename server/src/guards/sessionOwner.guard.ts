import {
	Injectable,
	CanActivate,
	ExecutionContext,
	HttpException,
	HttpStatus,
	mixin,
	Type,
} from '@nestjs/common';

import type { Request } from 'express';
import { CookieUtils } from '../utils/cookieUtils.ts';

import * as Session_DTO from '../modules/authentication/dto/session.dto.ts';
import { SessionsService } from '../modules/authentication/services/session.service.ts';

export const sessionOwnerGuard = (
	paramName: string,
	src: 'body' | 'params' | 'query' = 'params',
): Type<CanActivate> => {
	@Injectable()
	class SessionOwnerGuardMixin implements CanActivate {
		constructor(readonly sessionService: SessionsService) {}

		async canActivate(context: ExecutionContext): Promise<boolean> {
			const request = context.switchToHttp().getRequest<Request>();
			const sessionCookie: unknown = request.cookies?.session;

			if (!sessionCookie || typeof sessionCookie !== 'string')
				throw new HttpException('Session Cookie undefined', HttpStatus.BAD_REQUEST);

			const cookie = await CookieUtils.handle(
				sessionCookie,
				Session_DTO.CookieSessionDataDto,
			);
			if (!cookie)
				throw new HttpException(
					'Session data in cookies was not validated',
					HttpStatus.BAD_REQUEST,
				);

			const executorSessionId = cookie.sessionId;

			const source = request[src] as Record<string, unknown> | undefined;
			const targetUserSessionId = source?.[paramName];

			if (!targetUserSessionId || typeof targetUserSessionId !== 'string')
				throw new HttpException('targetUserId must be a string', HttpStatus.BAD_REQUEST);

			return executorSessionId === targetUserSessionId;
		}
	}

	return mixin(SessionOwnerGuardMixin);
};
