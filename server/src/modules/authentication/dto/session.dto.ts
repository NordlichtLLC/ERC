import { IsBoolean, IsInt, IsOptional, IsString } from 'class-validator';

export class SessionRedisDataDto {
	@IsString()
	declare readonly sessionKey: string;

	@IsInt()
	declare readonly userId: number;
}

export class CookieSessionDataDto {
	@IsString()
	declare readonly sessionKey: string;

	@IsString()
	declare readonly sessionId: string;
}

export class SessionCreateSessionControllerDto {
	@IsString()
	declare readonly email: string;

	@IsString()
	declare readonly password: string;

	@IsOptional()
	@IsBoolean()
	declare readonly statusCode?: boolean;
}

export class SessionCompareControllerBodyDto {
	@IsString()
	declare readonly sessionKey: string;

	@IsString()
	declare readonly sessionId: string;

	@IsOptional()
	@IsBoolean()
	declare readonly statusCode?: boolean;
}

export class SessionDeleteControllerBodyDto {
	@IsOptional()
	@IsBoolean()
	declare readonly statusCode?: boolean;

	@IsString()
	declare readonly sessionId: string;
}
