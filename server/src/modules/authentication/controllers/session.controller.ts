import { Body, Controller, Delete, Post, Res } from '@nestjs/common';
import { SessionsService } from '../services/session.service.ts';

import * as DTO from '../dto/session.dto.ts';
import * as SessionTypes from '../types/session.types.ts';
import type { Response } from 'express';

import { ReturnDataFactory } from '../../../utils/returnDataFactory.ts';

@Controller('session')
export class SessionController {
	constructor(private readonly sessionsService: SessionsService) {}

	@Post()
	async createSession(
		@Body() dto: DTO.SessionCreateSessionControllerDto,
		@Res({ passthrough: true }) response: Response,
	): Promise<SessionTypes.SessionCreateControllerResponseDto> {
		const meta = await this.sessionsService.create({
			by: 'email',
			accountEmail: dto.email,
			password: dto.password,
		});

		const sessionData = {
			sessionId: meta.container.sessionId,
			sessionKey: meta.container.originSessionKey,
		};

		response.cookie('session', JSON.stringify(sessionData), {
			httpOnly: true,
			secure: process.env.APP_CONFIG_TYPE === 'production',
			sameSite: 'lax',
			path: '/',
			maxAge: 1000 * 60 * 60 * 24 * 30,
		});

		const packed = ReturnDataFactory.pack(
			{
				context: meta.context,
				statusCode: 201,
			},
			{ statusCode: dto.statusCode },
		);

		return packed;
	}

	@Post('compare')
	async compareSession(
		@Body() dto: DTO.SessionCompareControllerBodyDto,
	): Promise<SessionTypes.SessionCompareControllerResponseDto> {
		const meta = await this.sessionsService.compare({
			sessionId: dto.sessionId,
			sessionKey: dto.sessionKey,
		});

		const packed = ReturnDataFactory.pack(
			{
				context: meta.context,
				container: {
					result: meta.result,
				},
				statusCode: 201,
			},
			{ statusCode: dto.statusCode, container: true },
		);

		return packed;
	}

	@Delete()
	async deleteSession(
		@Body() dto: DTO.SessionDeleteControllerBodyDto,
	): Promise<SessionTypes.SessionDeleteControllerResponseDto> {
		const meta = await this.sessionsService.delete({
			sessionId: dto.sessionId,
		});

		const packed = ReturnDataFactory.pack(
			{
				context: meta.context,
				statusCode: 200,
			},
			{ statusCode: dto.statusCode },
		);

		return packed;
	}
}
