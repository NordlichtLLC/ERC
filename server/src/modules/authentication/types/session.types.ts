export interface SessionControllerResponse {
	statusCode?: number;
	context: string;
}

export type SessionCreateServiceParamsDto =
	| {
			accountId: number;
			by: 'id';
			password: string;
	  }
	| {
			by: 'email';
			accountEmail: string;
			password: string;
	  };
export interface SessionCreateServiceMetaDto {
	context: string;
	container: {
		originSessionKey: string;
		sessionId: string;
	};
}

export interface SessionCompareServiceParamsDto {
	sessionKey: string;
	sessionId: string;
}
export interface SessionCompareServiceMetaDto {
	context: string;
	result: boolean;
}

export interface SessionDeleteServiceParamsDto {
	sessionId: string;
}
export interface SessionDeleteServiceMetaDto {
	context: string;
}

export interface SessionGetUserServiceParamsDto {
	sessionId: string;
}
export interface SessionGetUserServiceMetaDto {
	context: string;
	userId: number;
}

export type SessionCreateControllerResponseDto = SessionControllerResponse;
export type SessionDeleteControllerResponseDto = SessionControllerResponse;
export type SessionCompareControllerResponseDto = SessionControllerResponse & {
	container: {
		result: boolean;
	};
};
