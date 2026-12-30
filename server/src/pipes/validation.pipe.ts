import {
	ArgumentMetadata,
	HttpException,
	HttpStatus,
	Injectable,
	PipeTransform,
} from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

const SKIP_TYPES: unknown[] = [String, Boolean, Number, Array, Object];

@Injectable()
export class ValidationPipe implements PipeTransform {
	async transform(value: unknown, { metatype, type }: ArgumentMetadata): Promise<unknown> {
		if (type === 'custom' || !metatype || SKIP_TYPES.includes(metatype)) {
			return value;
		}

		const obj = plainToInstance<object, unknown>(metatype, value);
		const errors = await validate(obj);

		if (errors.length > 0) {
			throw new HttpException(
				`${errors[0]?.property} - ${Object.values(errors[0]?.constraints ?? {}).join(', ') || 'Failed to trace error'}`,
				HttpStatus.BAD_REQUEST,
			);
		}
		return obj;
	}
}
