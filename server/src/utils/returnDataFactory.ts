/**
 * Фабрика сборки данных для возврата
 * 
 * Чтобы добавить новое опциональное поле, нужно выполнить следующее:
 * 1) Добавить поле в PackFlags с теми же типами, что и другие поля
 * 2) Добавить поле в ConditionalField, как это выполнено в PackedResponse с statusCode, container и meta
 * 3) В методе упаковки идентично добавить логику поля
 * 
 * Само использование pack:
 * В контроллере вместо возврата обычного объекта, нужно упаковать данные, делается это методом ReturnDataFactory.pack
 * Первым аргументом указываются все данные, что может возвращать эндпоинт (context и statusCode обязательны)
 * Вторым аргументом указывается объект с теми же ключами, но с булевым значением
 * false - не возвращает данные с этого ключа клиенту, true/undefined/null - возвращает
 * 
 */




type PackFlags = {
	statusCode?: boolean | undefined;
	container?: boolean | undefined;
	meta?: boolean | undefined;
};

type EmptyObject = Record<never, never>;

type ConditionalField<K extends string, V, F> = [F] extends [false]
	? EmptyObject
	: [F] extends [true | undefined]
		? { [P in K]: V }
		: { [P in K]?: V };

type PackedResponse<
	T extends {
		context: string;
		statusCode: number;
	},
	F extends PackFlags,
> = Pick<T, 'context'> &
	ConditionalField<'statusCode', T['statusCode'], F['statusCode']> &
	('container' extends keyof T
		? ConditionalField<'container', T['container'], F['container']>
		: EmptyObject) &
	('meta' extends keyof T 
		? ConditionalField<'meta', T['meta'], F['meta']>
        : EmptyObject);

export class ReturnDataFactory {
	static pack<
		const T extends {
			context: string;
			statusCode: number;
		},
		const F extends PackFlags = EmptyObject,
	>(data: T, flags?: F): PackedResponse<T, F> {
		const { context, statusCode, container } = data as T & {
			container?: unknown;
			meta?: unknown;
		};

		const result: Record<string, unknown> = {
			context,
		};

		if (flags?.statusCode !== false) {
			result.statusCode = statusCode;
		}

		if (flags?.container !== false && 'container' in data) {
			result.container = container;
		}

		if (flags?.meta !== false && 'meta' in data) {
			result.meta = data.meta;
		}

		return result as PackedResponse<T, F>;
	}
}
