import type { Order } from '../models/order.model.ts';

export enum OrderReason {
	PURCHASE = 'purchase',
	RETURN = 'return',
	OTHER = 'other',
}
export enum OrderStatus {
	SENT = 'sent',
	IN_PROCESS = 'in process',
	EXECUTED = 'executed',
	REFUSE = 'refuse',
	CANCEL = 'cancel',
}

export type OrderGetAllServiceBy = 'org' | 'branch';
export type OrderGetOneServiceBy = 'id';

export interface OrderCreationAttrs {
	organizationId: number;
	branchId: number;
	reason: OrderReason;
	paymentAmount: number;
	isAuto: boolean;
	senderEmployee: number | null;
	status: OrderStatus;
	comment: string | null;
}

export interface OrderCreateServiceParamsDto {
	branchId: number;
	reason: OrderReason;
	paymentAmount: number;
	isAuto: boolean;
	senderEmployee: number | null;
	comment: string | null;
}
export interface OrderCreateServiceMetaDto {
	context: string;
	container: Order;
}

export interface OrderSetStatusServiceParamsDto {
	messageId: number;
	executerId: number;
	force?: boolean;
}
export interface OrderSetStatusServiceMetaDto {
	context: string;
}

export interface OrderGetAllServiceParamsDto {
	by?: OrderGetAllServiceBy;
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
export interface OrderGetAllServiceMetaDto {
	context: string;
	container: Order[];
}

export interface OrderGetOneServiceParamsDto {
	by?: OrderGetOneServiceBy;
	subjectId: number;
	executerId: number;
	moreAbout?: {
		organization?: boolean;
		branch?: boolean;
		senderEmployee?: boolean;
	};
}
export interface OrderGetOneServiceMetaDto {
	context: string;
	container: Order;
}

export interface OrderCreateControllerResponseDto {
	statusCode?: number;
	context: string;
	meta?: {
		newObject: Order;
	};
}
export interface OrderSetStatusControllerResponseDto {
	statusCode?: number;
	context: string;
}
export interface OrderGetAllControllerResponseDto {
	statusCode?: number;
	context: string;
	container: Order[];
}
export interface OrderGetOneControllerResponseDto {
	statusCode?: number;
	context: string;
	container: Order;
}
