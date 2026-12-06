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
	newMessageObject: Order;
}
export interface OrderCreateControllerResponseDto {
	statusCode?: number;
	meta?: OrderCreateServiceMetaDto;
}
