import { IsInt, IsString } from 'class-validator';

export class SessionRedisDataDto {
	@IsString()
	declare readonly sessionKey: string;

	@IsInt()
	declare readonly userId: number;
}
