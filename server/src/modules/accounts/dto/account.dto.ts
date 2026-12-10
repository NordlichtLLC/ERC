import {
	IsEmail,
	IsString,
	IsInt,
	ValidateNested,
	IsDateString,
	IsEnum,
	IsOptional,
	IsBoolean,
} from 'class-validator';
import * as AccountTypes from '../types/account.types.ts';
import { Transform, Type } from 'class-transformer';

export class EmailConfirmationAccountDataDto {
	@IsEmail()
	declare readonly email: string;

	@IsString()
	declare readonly name: string;

	@IsString()
	declare readonly password: string;

	@IsDateString()
	declare readonly birthDate: string;

	@IsEnum(AccountTypes.AccountType)
	declare readonly type: AccountTypes.AccountType;
}

export class EmailChangingAccountDataDto {
	@IsInt()
	declare readonly id: number;

	@IsEmail()
	declare readonly newEmail: string;
}

export class EmailConfirmationRedisDto {
	@IsString()
	declare readonly id: string;

	@IsString()
	declare readonly token: string;

	@ValidateNested()
	@Type(() => EmailConfirmationAccountDataDto)
	declare readonly accountData: EmailConfirmationAccountDataDto;
}

export class PasswordChangingRedisDto {
	@IsInt()
	declare readonly id: string;

	@IsString()
	declare readonly token: string;

	@IsInt()
	declare readonly accountId: number;
}

export class EmailChangingRedisDto {
	@IsInt()
	declare readonly id: string;

	@IsString()
	declare readonly token: string;

	@ValidateNested()
	@Type(() => EmailChangingAccountDataDto)
	declare readonly accountData: EmailChangingAccountDataDto;
}

export class AccountRegisterControllerDto {
	@IsString()
	declare readonly emailConfirmId: string;

	@IsString()
	declare readonly emailConfirmToken: string;

	@IsOptional()
	@IsBoolean()
	declare readonly statusCode?: boolean;

	@IsOptional()
	@IsBoolean()
	declare readonly meta?: boolean;
}

export class AccountNewEmailConfirmDto {
	@ValidateNested()
	@Type(() => EmailConfirmationAccountDataDto)
	declare readonly accountData: EmailConfirmationAccountDataDto;

	@IsOptional()
	@IsBoolean()
	declare readonly statusCode?: boolean;
}

export class AccountGetOneControllerParamDto {
	@IsEnum(AccountTypes.InfoType)
	declare readonly infoType: AccountTypes.InfoType;

	@Type(() => Number)
	@IsInt()
	declare readonly subjectId: number;
}
export class AccountGetOneControllerQueryDto {
	@IsOptional()
	@Transform(({ value }: { value: unknown }) => {
		if (value === 'true') return true;
		if (value === 'false') return false;
		return value;
	})
	@IsBoolean()
	declare readonly statusCode?: boolean;
}

export class AccountDeleteControllerParamDto {
	@Type(() => Number)
	@IsInt()
	declare readonly subjectId: number;
}
export class AccountDeleteControllerQueryDto {
	@IsOptional()
	@Transform(({ value }: { value: unknown }) => {
		if (value === 'true') return true;
		if (value === 'false') return false;
		return value;
	})
	@IsBoolean()
	declare readonly statusCode?: boolean;
}