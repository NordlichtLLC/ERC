import {
	IsEmail,
	IsString,
	IsInt,
	ValidateNested,
	IsDateString,
	IsEnum,
	IsOptional,
	IsBoolean,
	IsDefined,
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

	@IsDefined({ message: 'Account data is required' })
	@ValidateNested()
	@Type(() => EmailConfirmationAccountDataDto)
	declare readonly accountData: EmailConfirmationAccountDataDto;
}

export class PasswordChangingRedisDto {
	@IsString()
	declare readonly id: string;

	@IsString()
	declare readonly token: string;

	@IsInt()
	declare readonly accountId: number;
}

export class EmailChangingRedisDto {
	@IsString()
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
	@IsDefined({ message: 'Account data is required' })
	@ValidateNested({ message: 'Invalid account credentials' })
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
export class AccountDeleteControllerDto {
	@IsOptional()
	@IsBoolean()
	declare readonly statusCode?: boolean;

	@IsInt()
	declare readonly executerId: number;
}

export class AccountBlockControllerParamDto {
	@Type(() => Number)
	@IsInt()
	declare readonly subjectId: number;
}
export class AccountBlockControllerDto {
	@IsOptional()
	@IsBoolean()
	declare readonly statusCode?: boolean;

	@IsOptional()
	@IsString()
	declare readonly reason?: string;

	@IsInt()
	declare readonly executerId: number;
}

export class AccountUnBlockControllerParamDto {
	@Type(() => Number)
	@IsInt()
	declare readonly subjectId: number;
}
export class AccountUnBlockControllerDto {
	@IsOptional()
	@IsBoolean()
	declare readonly statusCode?: boolean;

	@IsOptional()
	@IsString()
	declare readonly reason?: string;

	@IsInt()
	declare readonly executerId: number;
}

export class AccountNewPasswordControllerDto {
	@IsOptional()
	@IsBoolean()
	declare readonly statusCode?: boolean;

	@IsInt()
	declare readonly accountId: number;
}

export class AccountSetNewPasswordControllerDto {
	@IsOptional()
	@IsBoolean()
	declare readonly statusCode?: boolean;

	@IsString()
	declare readonly newPassword: string;
	
	@IsString()
	declare readonly changingPasswordId: string;
	
	@IsString()
	declare readonly changingPasswordToken: string;
}

export class AccountChangePasswordControllerDto {
	@IsOptional()
	@IsBoolean()
	declare readonly statusCode?: boolean;

	@IsString()
	declare readonly newPassword: string;
	
	@IsInt()
	declare readonly accountId: number;
}

export class AccountNewEmailControllerDto {
	@IsOptional()
	@IsBoolean()
	declare readonly statusCode?: boolean;

	@IsString()
	@IsEmail()
	declare readonly newEmail: string;
	
	@IsInt()
	declare readonly accountId: number;
}

export class AccountSetNewEmailControllerDto {
	@IsOptional()
	@IsBoolean()
	declare readonly statusCode?: boolean;

	@IsString()
	declare readonly emailChangeId: string;

	@IsString()
	declare readonly emailChangeToken: string;
}

export class AccountSetInfoControllerDto {
	@IsOptional()
	@IsBoolean()
	declare readonly statusCode?: boolean;

	@IsInt()
	declare readonly accountId: number; 
	
	@IsEnum(AccountTypes.AccountType)
	declare readonly accountType: AccountTypes.AccountType;

	@IsDateString()
	declare readonly birthDate: string; 

	@IsString()
	declare readonly name: string;
}