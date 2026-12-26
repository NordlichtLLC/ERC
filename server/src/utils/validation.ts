import type { ClassConstructor } from 'class-transformer';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

type ReturnData<T> =
	| {
			instance: T;
			passed: true;
	  }
	| {
			instance?: never;
			passed: false;
	  };

export async function validation<T extends object>(
	instance: ClassConstructor<T>,
	data: unknown,
): Promise<ReturnData<T>> {
	const dataInstance = plainToInstance(instance, data);
	const errors = await validate(dataInstance);

	if (errors.length > 0) return { passed: false };
	else return { instance: dataInstance, passed: true };
}
