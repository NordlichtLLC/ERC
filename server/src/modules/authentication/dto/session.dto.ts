import { IsBoolean, IsInt, IsOptional, IsString } from 'class-validator';

export class SessionRedisDataDto {
	@IsString()
	declare readonly sessionKey: string;

	@IsInt()
	declare readonly userId: number;
}

export class SessionSignInControllerDto {
	@IsString()
	declare readonly email: string;

	@IsString()
	declare readonly password: string;

	@IsOptional()
	@IsBoolean()
	declare readonly statusCode?: boolean;
}
