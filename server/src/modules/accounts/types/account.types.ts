import type { EmailConfirmationAccountDataDto } from '../dto/account.dto.ts';
import type { Account } from '../models/account.model.ts';

export enum AccountType {
	MANAGER = 'manager',
	EMPLOYEE = 'employee',
	CUSTOMER = 'customer',
	OTHER = 'other',
}

export type AccountGetOneBy = 'id' | 'email';

export enum InfoType {
	PUBLIC = 'public',
	PRIVATE = 'private',
	FULL = 'full',
	ADMIN = 'admin',
}

export interface AccountControllerResponse {
	statusCode?: number;
	context: string;
}

export interface AccountGetData {
	email: string;
	name: string;
	password?: string;
	birthDate: string;
	type: AccountType;
	isBlocked?: boolean;
}

export interface AccountCreationAttrs {
	email: string;
	name: string;
	password: string;
	birthDate: string;
	type: AccountType;
	id?: number;
	isBlocked?: boolean;
}

export type AccountRegisterServiceParamsDto =
	| {
			emailConfirmId: string;
			force: true;
			emailConfirmToken?: string;
	  }
	| {
			emailConfirmId: string;
			force?: false;
			emailConfirmToken: string;
	  };
export interface AccountRegisterServiceMetaDto {
	context: string;
	container: Account;
}

export interface AccountNewConfirmServiceParamsDto {
	accountData: EmailConfirmationAccountDataDto;
}
export interface AccountNewConfirmServiceMetaDto {
	context: string;
}

export type AccountGetOneServiceParamsDto =
	| {
			executerId?: number | undefined | null;
			by: 'id';
			subjectByInfo: number;
			hiddenInfo?: {
				password?: boolean;
				isBlocked?: boolean;
			};
	  }
	| {
			executerId?: number | undefined | null;
			by: 'email';
			subjectByInfo: string;
			hiddenInfo?: {
				password?: boolean;
				isBlocked?: boolean;
			};
	  };
export interface AccountGetOneServiceMetaDto {
	context: string;
	container: {
		id: number;
		email: string;
		name: string;
		password?: string;
		birthDate: string;
		type: AccountType;
		isBlocked?: boolean;
	};
}

export interface AccountDeleteServiceParamsDto {
	executerId: number;
	accountId: number;
}
export interface AccountDeleteServiceMetaDto {
	context: string;
}

export interface AccountSetBlockServiceParamsDto {
	executerId: number;
	accountId: number;
	reason?: string;
	blockStatus: boolean;
}
export interface AccountSetBlockServiceMetaDto {
	context: string;
}

export interface AccountNewChangePasswordServiceParamsDto {
	accountId: number;
}
export interface AccountNewChangePasswordServiceMetaDto {
	context: string;
}

export type AccountSetPasswordServiceParamsDto =
	| {
			accountId: number;
			newPassword: string;
			force: true;
	  }
	| {
			changingPasswordId: string;
			changingPasswordToken: string;
			newPassword: string;
			force?: false;
	  };
export interface AccountSetPasswordServiceMetaDto {
	context: string;
}

export interface AccountChangeEmailServiceParamsDto {
	newEmail: string;
	accountId: number;
}
export interface AccountChangeEmailServiceMetaDto {
	context: string;
}

export type AccountConfirmEmailChangeServiceParamsDto =
	| {
			emailChangeId: string;
			force: true;
			emailChangeToken?: string;
	  }
	| {
			emailChangeId: string;
			force?: false;
			emailChangeToken: string;
	  };
export interface AccountConfirmEmailChangeServiceMetaDto {
	context: string;
}

export interface AccountSetInfoServiceParamsDto {
	name: string;
	birthDate: string;
	accountType: AccountType;
	accountId: number;
}
export interface AccountSetInfoServiceMetaDto {
	context: string;
}

export interface AccountCheckServiceParamsDto {
	accountId: number;
}
export interface AccountCheckServiceMetaDto {
	context: string;
	result: boolean;
}

export interface AccountPasswordCompareParamsDto {
	accountId: number;
	password: string;
}
export interface AccountPasswordCompareMetaDto {
	context: string;
	result: boolean;
}

// Reponse

export type AccountRegisterControllerResponseDto = AccountControllerResponse & {
	meta?: {
		newObject: Account;
	};
};
export type AccountGetOneControllerResponseDto = AccountControllerResponse & {
	container: AccountGetData;
};
export type AccountNewEmailConfirmControllerResponseDto = AccountControllerResponse;
export type AccountDeleteControllerResponseDto = AccountControllerResponse;
export type AccountBlockControllerResponseDto = AccountControllerResponse;
export type AccountUnBlockControllerResponseDto = AccountControllerResponse;
export type AccountNewPasswordControllerResponseDto = AccountControllerResponse;
export type AccountSetNewPasswordControllerResponseDto = AccountControllerResponse;
export type AccountChangePasswordControllerResponseDto = AccountControllerResponse;
export type AccountNewEmailControllerResponseDto = AccountControllerResponse;
export type AccountSetNewEmailControllerResponseDto = AccountControllerResponse;
export type AccountSetInfoControllerResponseDto = AccountControllerResponse;
