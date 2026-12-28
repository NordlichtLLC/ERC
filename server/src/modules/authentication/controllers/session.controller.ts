import { Body, Controller, Post, Res } from '@nestjs/common';
import { SessionsService } from '../services/session.service.ts';

import type * as DTO from '../dto/session.dto.ts';
import type * as SessionTypes from '../types/session.types.ts';
import type { Response } from 'express';

import { ReturnDataFactory } from '../../../utils/returnDataFactory.ts';

@Controller('session')
export class SessionController {
	constructor(private readonly sessionsService: SessionsService) {}

	@Post()
	async createSession(
		@Body() dto: DTO.SessionSignInControllerDto,
		@Res({ passthrough: true }) response: Response,
	): Promise<SessionTypes.SessionSignInControllerResponseDto> {
		const meta = await this.sessionsService.create({
			by: 'email',
			accountEmail: dto.email,
			password: dto.password,
		});

		const sessionData = {};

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
}
