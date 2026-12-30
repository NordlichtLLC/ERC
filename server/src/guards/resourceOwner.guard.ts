import {
    Injectable,
    CanActivate,
    ExecutionContext,
    HttpException,
    HttpStatus,
    mixin,
    Type
} from '@nestjs/common';

import type { Request } from 'express';
import { CookieUtils } from '../utils/cookieUtils.ts';

import * as Session_DTO from '../modules/authentication/dto/session.dto.ts'
import { SessionsService } from '../modules/authentication/services/session.service.ts';


export const resourceOwnerGuard = (paramName: string, src: 'body' | 'params' | 'query' = 'params'): Type<CanActivate> => {
    @Injectable()
    class OwnershipGuardMixin implements CanActivate {
        constructor(
            readonly sessionService: SessionsService
        ) {}
        
        async canActivate(context: ExecutionContext): Promise<boolean> {
            const request = context.switchToHttp().getRequest<Request>();

            if(!request.cookies?.session)
                throw new HttpException('Session Cookie undefined', HttpStatus.BAD_REQUEST);

            const cookie = await CookieUtils.handle(request.cookies?.session, Session_DTO.CookieSessionDataDto);
            if(!cookie) throw new HttpException('Session data in cookies was not validated', HttpStatus.BAD_REQUEST);

            const executorId = (await this.sessionService.getUser({ sessionId: cookie.sessionId })).userId;
            
            let targetUserId: number;
            
            switch(src) {
                case 'body': targetUserId = request.body[paramName]; break;
                case 'params': targetUserId = Number(request.params[paramName]); break;
                case 'query': targetUserId = Number(request.query[paramName]); break;
                default: throw new HttpException('Unhandled src in resourceOwnerGuard', HttpStatus.INTERNAL_SERVER_ERROR);
            }

            if(!targetUserId) throw new HttpException('targetUserId must be a number', HttpStatus.BAD_REQUEST);

            return executorId === targetUserId;
        }
    }

    return mixin(OwnershipGuardMixin);
};