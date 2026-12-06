import {
	IsBoolean,
	IsEnum,
	IsNumber,
	IsString,
	Min,
	ValidateIf,
	MinLength,
	IsOptional,
} from 'class-validator';
import * as OrderType from '../types/order.types.ts';

export class OrderCreateControllerDto {
	@IsNumber({}, { message: 'Branch ID must be a number' })
	declare readonly branchId: number;

	@IsEnum(OrderType.OrderReason)
	declare readonly reason: OrderType.OrderReason;

	@IsNumber({}, { message: 'Payment amount must be a number' })
	@Min(1, { message: 'Payment amount must be greater than zero' })
	declare readonly paymentAmount: number;

	@IsBoolean({ message: 'isAuto must be a boolean value' })
	declare readonly isAuto: boolean;

	@ValidateIf((_, value) => value !== null)
	@IsNumber({}, { message: 'Sender Employee must be a number or null' })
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
