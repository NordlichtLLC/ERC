import {
    Injectable,
    CanActivate,
    ExecutionContext,
    HttpException,
    HttpStatus
} from '@nestjs/common';

import type { Request } from 'express';
import { CookieUtils } from '../utils/cookieUtils.ts';

import * as Session_DTO from '../modules/authentication/dto/session.dto.ts'
import { SessionsService } from '../modules/authentication/services/session.service.ts';

@Injectable()
export class SessionGuard implements CanActivate {
    constructor(
        readonly sessionService: SessionsService
    ) {}

    async canActivate(context: ExecutionContext): Promise<boolean> {
        const request = context.switchToHttp().getRequest<Request>();

        if(!request.cookies?.session)
            throw new HttpException('Session Cookie undefined', HttpStatus.BAD_REQUEST);

        const cookie = await CookieUtils.handle(request.cookies?.session, Session_DTO.CookieSessionDataDto);
        if(!cookie) throw new HttpException('Session data in cookies was not validated', HttpStatus.BAD_REQUEST);

        const meta = await this.sessionService.compare({ sessionId: cookie.sessionId, sessionKey: cookie.sessionKey });

        if(meta.result) {
            const executorId = (await this.sessionService.getUser({ sessionId: cookie.sessionId })).userId;

            request.executorId = executorId;
        }

        return meta.result;
    }
}