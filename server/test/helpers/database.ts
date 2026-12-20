import { getModelToken } from '@nestjs/sequelize';
import type { INestApplication } from '@nestjs/common';

import { Account } from '../../src/modules/accounts/models/account.model.ts';

export class TestDatabase {
	static async clearAccounts(app: INestApplication): Promise<void> {
		const accountModel = app.get<typeof Account>(getModelToken(Account));

		await accountModel.destroy({
			where: {},
			truncate: true,
		});
	}
}
