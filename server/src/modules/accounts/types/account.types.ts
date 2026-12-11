import type { EmailConfirmationAccountDataDto } from '../dto/account.dto.ts';
import type { Account } from '../models/account.model.ts';

export enum AccountType {
	MANAGER = 'manager',
	EMPLOYEE = 'employee',
	CUSTOMER = 'customer',
	OTHER = 'other',
}

export type AccountGetOneBy = 'id';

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

export interface AccountGetOneServiceParamsDto {
	executerId: number;
	by?: AccountGetOneBy;
	subjectId: number;
	hiddenInfo?: {
		password?: boolean;
		isBlocked?: boolean;
	};
}
export interface AccountGetOneServiceMetaDto {
	context: string;
	container: {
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




// Reponse

export interface AccountRegisterControllerResponseDto extends AccountControllerResponse {
	meta?: {
		newObject: Account;
	};
}
export interface AccountGetOneControllerResponseDto extends AccountControllerResponse {
	container: AccountGetData;
}
export interface AccountNewEmailConfirmControllerResponseDto extends AccountControllerResponse {}
export interface AccountDeleteControllerResponseDto extends AccountControllerResponse {}
export interface AccountBlockControllerResponseDto extends AccountControllerResponse {}
export interface AccountUnBlockControllerResponseDto extends AccountControllerResponse {}
export interface AccountNewPasswordControllerResponseDto extends AccountControllerResponse {}
export interface AccountSetNewPasswordControllerReponseDto extends AccountControllerResponse {}
export interface AccountChangePasswordControllerReponseDto extends AccountControllerResponse {}
export interface AccountNewEmailControllerReponseDto extends AccountControllerResponse {}
export interface AccountSetNewEmailControllerReponseDto extends AccountControllerResponse {}
export interface AccountSetInfoControllerResponseDto extends AccountControllerResponse {}