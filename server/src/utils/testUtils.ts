import { mock } from 'jest-mock-extended';
import * as Types from '../modules/accounts/types/account.types.ts';
import type { Account } from '../modules/accounts/models/account.model.ts';
import type { UUID } from 'node:crypto';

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

	DTOFactory<T extends object>(object: T): T {
		return { ...object };
	}

	UUIDFactory(uuid: UUID[]): UUID[] {
		return uuid;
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
}

export class TestUtils {
	static readonly accountTests = new AccountTests();
	static readonly e2e = {
		accountTests: new E2E_AccountTests(),
	};
}
