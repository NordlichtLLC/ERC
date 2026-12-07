import type { Sale } from '../models/sale.model.ts';

export type SaleGetAllServiceBy = 'org' | 'branch';
export type SaleGetOneServiceBy = 'id';

export enum SaleReason {
	PAYMENT = 'payment',
	RETURN = 'return',
	OTHER = 'other',
}
export enum SaleStatus {
	SENT = 'sent',
	IN_PROCESS = 'in process',
	EXECUTED = 'executed',
	REFUSE = 'refuse',
	CANCEL = 'cancel',
}

export interface SaleCreationAttrs {
	organizationId: number;
	branchId: number;
	reason: SaleReason;
	paymentAmount: number;
	isAuto: boolean;
	senderEmployee: number | null;
	status: SaleStatus;
	comment: string | null;
}

export interface SaleCreateServiceParamsDto {
	branchId: number;
	reason: SaleReason;
	paymentAmount: number;
	isAuto: boolean;
	senderEmployee: number | null;
	comment: string | null;
}
export interface SaleCreateServiceMetaDto {
	context: string;
	container: Sale;
}

export interface SaleSetStatusServiceParamsDto {
	messageId: number;
	executerId: number;
	force?: boolean;
}
export interface SaleSetStatusServiceMetaDto {
	context: string;
}

export interface SaleGetAllServiceParamsDto {
	by?: SaleGetAllServiceBy;
	subjectId: number;
	limit: number;
	offset: number;
	force?: boolean;
	executerId: number;
	moreAbout?: {
		organization?: boolean;
		branch?: boolean;
		senderEmployee?: boolean;
	};
}
export interface SaleGetAllServiceMetaDto {
	context: string;
	container: Sale[];
}

export interface SaleGetOneServiceParamsDto {
	by?: SaleGetOneServiceBy;
	subjectId: number;
	executerId: number;
	moreAbout?: {
		organization?: boolean;
		branch?: boolean;
		senderEmployee?: boolean;
	};
}
export interface SaleGetOneServiceMetaDto {
	context: string;
	container: Sale;
}

export interface SaleCreateControllerResponseDto {
	statusCode?: number;
	context: string;
	meta?: {
		newObject: Sale;
	};
}
export interface SaleSetStatusControllerResponseDto {
	statusCode?: number;
	context: string;
}
export interface SaleGetAllControllerResponseDto {
	statusCode?: number;
	context: string;
	container: Sale[];
}
export interface SaleGetOneControllerResponseDto {
	statusCode?: number;
	context: string;
	container: Sale;
}
