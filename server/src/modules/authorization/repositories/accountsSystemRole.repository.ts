import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { WhereOptions, Attributes } from 'sequelize';

import { AccountsSystemRole } from '../models/accountsSystemRole.model.ts';

import * as AccountsSystemRoleTypes from '../types/accountsSystemRole.types.ts';

@Injectable()
export class AccountsSystemRolesRepository {
    constructor(
        @InjectModel(AccountsSystemRole)
        private AccountsSystemRoleModel: typeof AccountsSystemRole,
    ) {}

    async create(data: AccountsSystemRoleTypes.AccountsSystemRoleCreationAttrs) {
        return await this.AccountsSystemRoleModel.create(data);
    }

    async getAll(where: WhereOptions | null = null) {
        if (where === null) return await this.AccountsSystemRoleModel.findAll();
        else return await this.AccountsSystemRoleModel.findAll({ where });
    }

    async getByPk(id: number) {
        return await this.AccountsSystemRoleModel.findByPk(id);
    }

    async getByAccountId(accountId: number) {
        return await this.AccountsSystemRoleModel.findOne({ where: { accountId } });
    }

    async getBySystemRoleId(systemRoleId: number) {
        return await this.AccountsSystemRoleModel.findOne({ where: { systemRoleId } });
    }

    async deleteByInstance(systemRoleInstance: AccountsSystemRole) {
        await systemRoleInstance.destroy();
    }

    async deleteByFinding(where: WhereOptions) {
        return await this.AccountsSystemRoleModel.destroy({ where });
    }

    async updateByInstance(systemRoleInstance: AccountsSystemRole, updateData: Partial<Attributes<AccountsSystemRole>>) {
        return await systemRoleInstance.update(updateData);
    }

    async updateByFinding(
        where: WhereOptions,
        updateData: Partial<Attributes<AccountsSystemRole>>,
        returning: boolean = false,
    ) {
        return await this.AccountsSystemRoleModel.update(updateData, { where, returning });
    }
}
