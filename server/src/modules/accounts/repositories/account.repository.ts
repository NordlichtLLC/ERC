import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { WhereOptions, Order as OrderSequelize, Attributes } from 'sequelize';

import { Account } from '../models/account.model.ts';

import * as AccountTypes from '../types/account.types.ts';

@Injectable()
export class AccountsRepository {
	constructor(
		@InjectModel(Account)
		private AccountModel: typeof Account,
	) {}

	async create(data: AccountTypes.AccountCreationAttrs) {
		return await this.AccountModel.create(data);
	}

	async getAll(where: WhereOptions | null = null) {
		if (where === null) return await this.AccountModel.findAll();
		else return await this.AccountModel.findAll({ where });
	}

	async getAllPagination(
		limit: number,
		offset: number,
		order: OrderSequelize,
		where: WhereOptions | null = null,
	) {
		const paginationOptions = { limit, offset, order };

		if (where === null) return await this.AccountModel.findAll({ ...paginationOptions });
		else return await this.AccountModel.findAll({ where, ...paginationOptions });
	}

	async getByPk(id: number) {
		return await this.AccountModel.findByPk(id);
	}

	async getByEmail(email: string) {
		return await this.AccountModel.findOne({ where: { email } });
	}

	async deleteByInstance(accountInstance: Account) {
		await accountInstance.destroy();
	}

	async deleteByFinding(where: WhereOptions) {
		return await this.AccountModel.destroy({ where });
	}

	async updateByInstance(accountInstance: Account, updateData: Partial<Attributes<Account>>) {
		return await accountInstance.update(updateData);
	}

	async updateByFinding(
		where: WhereOptions,
		updateData: Partial<Attributes<Account>>,
		returning: boolean = false,
	) {
		return await this.AccountModel.update(updateData, { where, returning });
	}
}
