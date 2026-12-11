import {
	ArgumentMetadata,
	HttpException,
	HttpStatus,
	Injectable,
	PipeTransform,
} from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

@Injectable()
export class ValidationPipe implements PipeTransform {
	async transform(value: unknown, metadata: ArgumentMetadata): Promise<unknown> {
		const { metatype } = metadata;

		if (!metatype) return value;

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
