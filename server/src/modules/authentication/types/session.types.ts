export interface SessionControllerResponse {
	statusCode?: number;
	context: string;
}

export interface SessionCreateServiceParamsDto {
	accountId: number;
}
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

export interface SessionDisconnectServiceParamsDto {
	sessionId: string;
}
export interface SessionDisconnectServiceMetaDto {
	context: string;
}
