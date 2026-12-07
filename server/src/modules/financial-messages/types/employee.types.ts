import type { Employee } from '../models/employee.model.ts';

export type EmployeeGetAllServiceBy = 'org' | 'branch';
export type EmployeeGetOneServiceBy = 'id';

export enum EmployeeReason {
	SALARY = 'salary',
	OVERTIME = 'overtime',
	PROMOTION = 'promotion',
	CONSEQUENCE = 'consequence',
	COMPENSATION = 'compensation',
	VACATION_PAY = 'vacation_pay',
	ALLOWANCE = 'allowance',
	TRAVEL_ALLOWANCE = 'travel_allowance',
	DISMISSAL = 'dismissal',
	OTHER = 'other',
}
export enum EmployeeStatus {
	SENT = 'sent',
	IN_PROCESS = 'in process',
	EXECUTED = 'executed',
	REFUSE = 'refuse',
	CANCEL = 'cancel',
}

export interface EmployeeCreationAttrs {
	organizationId: number;
	branchId: number;
	reason: EmployeeReason;
	paymentAmount: number;
	isAuto: boolean;
	senderEmployee: number | null;
	status: EmployeeStatus;
	comment: string | null;
}

export interface EmployeeCreateServiceParamsDto {
	branchId: number;
	reason: EmployeeReason;
	paymentAmount: number;
	isAuto: boolean;
	senderEmployee: number | null;
	comment: string | null;
}
export interface EmployeeCreateServiceMetaDto {
	context: string;
	container: Employee;
}

export interface EmployeeSetStatusServiceParamsDto {
	messageId: number;
	executerId: number;
	force?: boolean;
}
export interface EmployeeSetStatusServiceMetaDto {
	context: string;
}

export interface EmployeeGetAllServiceParamsDto {
	by?: EmployeeGetAllServiceBy;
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
export interface EmployeeGetAllServiceMetaDto {
	context: string;
	container: Employee[];
}

export interface EmployeeGetOneServiceParamsDto {
	by?: EmployeeGetOneServiceBy;
	subjectId: number;
	executerId: number;
	moreAbout?: {
		organization?: boolean;
		branch?: boolean;
		senderEmployee?: boolean;
	};
}
export interface EmployeeGetOneServiceMetaDto {
	context: string;
	container: Employee;
}

export interface EmployeeCreateControllerResponseDto {
	statusCode?: number;
	context: string;
	meta?: {
		newObject: Employee;
	};
}
export interface EmployeeSetStatusControllerResponseDto {
	statusCode?: number;
	context: string;
}
export interface EmployeeGetAllControllerResponseDto {
	statusCode?: number;
	context: string;
	container: Employee[];
}
export interface EmployeeGetOneControllerResponseDto {
	statusCode?: number;
	context: string;
	container: Employee;
}
