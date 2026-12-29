import { mock } from 'jest-mock-extended';
import { expect, jest } from '@jest/globals';
import type { SpiedFunction } from 'jest-mock';
import * as Types from '../modules/accounts/types/account.types.ts';
import type { Account } from '../modules/accounts/models/account.model.ts';
import type { UUID } from 'node:crypto';
import { logger } from './logger.ts';
import type { pino } from 'pino';

export class TestAccountData implements Types.AccountCreationAttrs {
	id: number;
	birthDate: string;
	email: string;
	name: string;
	password: string;
	type: Types.AccountType;
	isBlocked: boolean;

	constructor(data: Types.AccountCreationAttrs) {
		this.id = data.id ?? 1;
		this.birthDate = data.birthDate;
		this.email = data.email;
		this.name = data.name;
		this.password = data.password;
		this.type = data.type;
		this.isBlocked = data.isBlocked ?? false;
	}

	updateData(overrides: Partial<Types.AccountCreationAttrs> = {}): TestAccountData {
		return new TestAccountData({
			...this,
			...overrides,
		});
	}

	toMock(): Account {
		return mock<Account>(this);
	}
}

class OptionalFields<T extends object, K extends keyof T> {
	constructor(
		private readonly fields: Omit<T, K>,
		private readonly optionalFields: Pick<T, K>,
	) {}

	getFieldsWithOptions(options: Partial<Record<K, boolean>>) {
		const result = { ...this.fields };

		for (const key of Object.keys(this.optionalFields) as K[]) {
			if (options[key]) {
				Object.assign(result, {
					[key]: this.optionalFields[key],
				});
			}
		}

		return result;
	}

	getFields(): Omit<T, K> {
		return this.fields;
	}
}

class AccountTests {
	private readonly sampleData: Types.AccountCreationAttrs = {
		id: 1,
		birthDate: '2008-04-01',
		email: 'example@gmail.com',
		name: 'Test name',
		password: 'example',
		type: Types.AccountType.CUSTOMER,
		isBlocked: false,
	};

	dataFactory(overrides: Partial<Types.AccountCreationAttrs> = {}) {
		const accountAttrs: Types.AccountCreationAttrs = {
			...this.sampleData,
			...overrides,
		};

		const foundAccountAttrs: Types.AccountCreationAttrs = {
			id: accountAttrs.id ?? 1,
			birthDate: accountAttrs.birthDate,
			email: accountAttrs.email,
			name: accountAttrs.name,
			password: accountAttrs.password,
			type: accountAttrs.type,
			isBlocked: accountAttrs.isBlocked ?? false,
		};

		return new TestAccountData(foundAccountAttrs);
	}

	optionalFieldsFactory<T extends object, K extends keyof T>(fields: T, optionalFields: K[]) {
		const permanentFields = { ...fields };
		const selectedOptionalFields = {} as Pick<T, K>;

		optionalFields.forEach(key => {
			delete permanentFields[key];
			Object.assign(selectedOptionalFields, {
				[key]: fields[key],
			});
		});

		return new OptionalFields<T, K>(permanentFields, selectedOptionalFields);
	}
}

class SessionTests {}

class E2E {
	public accountTests = new E2E_AccountTests();

	private loggerInfoSpy;
	private loggerWarnSpy;
	private loggerErrorSpy;

	constructor() {
		this.loggerInfoSpy = this.loggerSpyFactory('info');
		this.loggerWarnSpy = this.loggerSpyFactory('warn');
		this.loggerErrorSpy = this.loggerSpyFactory('error');
	}

	private loggerSpyFactory(type: 'info' | 'warn' | 'error'): SpiedFunction<pino.LogFn> {
		return jest.spyOn(logger, type);
	}

	private loggerExpectFactory(
		spy: SpiedFunction<pino.LogFn>,
		template: { duration: boolean } = { duration: false },
	) {
		const usingTemplate = template.duration
			? /^[A-Z]+ .* \(\d{3}\) - .* \(\d+ms\)$/
			: /^[A-Z]+ .* \(\d{3}\) - .*$/;

		expect(spy).toHaveBeenCalledWith(expect.stringMatching(usingTemplate));
	}

	public expect = {
		logger: {
			info: () => {
				this.loggerExpectFactory(this.loggerInfoSpy, { duration: true });
			},
			warn: () => {
				this.loggerExpectFactory(this.loggerWarnSpy);
			},
			error: () => {
				this.loggerExpectFactory(this.loggerErrorSpy);
			},
		},
	};

	public clearLoggerSpies() {
		this.loggerInfoSpy.mockClear();
		this.loggerWarnSpy.mockClear();
		this.loggerErrorSpy.mockClear();
	}

	public restoreLoggerSpies() {
		this.loggerInfoSpy.mockRestore();
		this.loggerWarnSpy.mockRestore();
		this.loggerErrorSpy.mockRestore();
	}
}

class E2E_AccountTests {
	private readonly sampleData: Types.AccountCreationAttrs = {
		birthDate: '2008-04-01',
		email: 'example@gmail.com',
		name: 'Test name',
		password: 'example',
		type: Types.AccountType.CUSTOMER,
		isBlocked: false,
	};

	dataFactory(overrides: Partial<Types.AccountCreationAttrs> = {}) {
		const accountAttrs: Types.AccountCreationAttrs = {
			...this.sampleData,
			...overrides,
		};

		return accountAttrs;
	}

	DTOFactory<T extends object>(object: T): T {
		return { ...object };
	}

	UUIDFactory(uuid: UUID[]): UUID[] {
		return uuid;
	}
}

type OptionalFieldsMatrix = Record<string, readonly unknown[]>;

type Combination<T extends OptionalFieldsMatrix> = {
	[K in keyof T as undefined extends T[K][number] ? K : never]?: Exclude<T[K][number], undefined>;
} & {
	[K in keyof T as undefined extends T[K][number] ? never : K]: T[K][number];
};

export class TestUtils {
	static readonly accountTests = new AccountTests();
	static readonly sessionTests = new SessionTests();
	static readonly e2e = new E2E();

	static DTOFactory<T extends object>(object: T): T {
		return { ...object };
	}

	static UUIDFactory(uuid: UUID[]): UUID[] {
		return uuid;
	}

	static getAllOptionsCases<T extends OptionalFieldsMatrix>(matrix: T): Array<Combination<T>> {
		const keys = Object.keys(matrix) as Array<keyof T>;

		let combinations: Combination<T>[] = [{} as Combination<T>];

		for (const key of keys) {
			const values = matrix[key];

			if (!values) continue;

			combinations = combinations.flatMap(combination =>
				values.map(value =>
					value === undefined ? { ...combination } : { ...combination, [key]: value },
				),
			);
		}

		return combinations;
	}
}
