import {
	IsBoolean,
	IsEnum,
	IsNumber,
	IsString,
	Min,
	ValidateIf,
	MinLength,
	IsOptional,
	IsInt,
	Max,
	IsIn,
} from 'class-validator';
import * as EmployeeType from '../types/employee.types.ts';
import { Type, Transform } from 'class-transformer';

export class EmployeeCreateControllerDto {
	@IsInt({ message: 'Branch ID must be a number' })
	declare readonly branchId: number;

	@IsEnum(EmployeeType.EmployeeReason)
	declare readonly reason: EmployeeType.EmployeeReason;

	@IsNumber({}, { message: 'Payment amount must be a number' })
	@Min(1, { message: 'Payment amount must be greater than zero' })
	declare readonly paymentAmount: number;

	@IsBoolean({ message: 'isAuto must be a boolean value' })
	declare readonly isAuto: boolean;

	@ValidateIf((_, value) => value !== null)
	@IsInt({ message: 'Sender Employee must be a number or null' })
	declare readonly senderEmployee: number | null;

	@ValidateIf((_, value) => value !== null)
	@IsString({ message: 'Comment must be a string or null' })
	@MinLength(1, { message: 'Field must contain at least 1 character' })
	declare readonly comment: string | null;

	@IsOptional()
	@IsBoolean({ message: 'needsMeta must be a boolean or null' })
	declare readonly needsMeta: boolean | null;

	@IsOptional()
	@IsBoolean({ message: 'needsStatusCode must be a boolean or null' })
	declare readonly needsStatusCode: boolean | null;
}

export class EmployeeSetStatusControllerParamDto {
	@Type(() => Number)
	@IsInt({ message: 'Message ID must be a number' })
	declare readonly messageId: number;

	@IsEnum(EmployeeType.EmployeeStatus)
	declare readonly status: EmployeeType.EmployeeStatus;
}
export class EmployeeSetStatusControllerBodyDto {
	@Type(() => Number)
	@IsInt({ message: 'Executer ID must be a number' })
	declare readonly executerId: number;

	@IsOptional()
	@IsBoolean({ message: 'needsStatusCode must be a boolean or null' })
	declare readonly needsStatusCode: boolean | null;
}

export class EmployeeGetOneControllerParamDto {
	@Type(() => Number)
	@IsInt({ message: 'Subject ID must be a number' })
	declare readonly subjectId: number;
}
export class EmployeeGetOneControllerQueryDto {
	@IsOptional()
	@Transform(({ value }: { value: unknown }) => {
		if (value === 'true') return true;
		if (value === 'false') return false;
		return value;
	})
	@IsBoolean({ message: 'needsStatusCode must be a boolean or null' })
	declare readonly needsStatusCode: boolean | null;
}

export class EmployeeGetAllControllerParamDto {
	@IsString({ message: 'Method must be a string' })
	@IsIn(['org', 'branch'], { message: "Method must be 'org' or 'branch'" })
	declare readonly method: EmployeeType.EmployeeGetAllServiceBy;

	@Type(() => Number)
	@IsInt({ message: 'Subject ID must be a number' })
	declare readonly subjectId: number;
}
export class EmployeeGetAllControllerQueryDto {
	@IsOptional()
	@Transform(({ value }: { value: unknown }) => {
		if (value === 'true') return true;
		if (value === 'false') return false;
		return value;
	})
	@IsBoolean({ message: 'needsStatusCode must be a boolean or null' })
	declare readonly needsStatusCode: boolean | null;

	@Type(() => Number)
	@IsInt({ message: 'Limit must be a number' })
	@Min(1, { message: 'Limit must be at least 1' })
	@Max(200, { message: 'Limit must be less than 200' })
	declare readonly limit: number;

	@Type(() => Number)
	@IsInt({ message: 'Limit must be a number' })
	@Min(0, { message: 'Limit must be 0 or greater' })
	declare readonly offset: number;
}
