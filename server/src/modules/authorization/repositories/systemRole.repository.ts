import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { WhereOptions, Attributes } from 'sequelize';

import { SystemRole } from '../models/systemRole.model.ts';

import * as SystemRoleTypes from '../types/systemRole.types.ts';

@Injectable()
export class SystemRolesRepository {
    constructor(
        @InjectModel(SystemRole)
        private SystemRoleModel: typeof SystemRole,
    ) {}

    async create(data: SystemRoleTypes.SystemRoleCreationAttrs) {
        return await this.SystemRoleModel.create(data);
    }

    async getAll(where: WhereOptions | null = null) {
        if (where === null) return await this.SystemRoleModel.findAll();
        else return await this.SystemRoleModel.findAll({ where });
    }

    async getByPk(id: number) {
        return await this.SystemRoleModel.findByPk(id);
    }

    async getByName(name: string) {
        return await this.SystemRoleModel.findOne({ where: { name } });
    }

    async deleteByInstance(systemRoleInstance: SystemRole) {
        await systemRoleInstance.destroy();
    }

    async deleteByFinding(where: WhereOptions) {
        return await this.SystemRoleModel.destroy({ where });
    }

    async updateByInstance(systemRoleInstance: SystemRole, updateData: Partial<Attributes<SystemRole>>) {
        return await systemRoleInstance.update(updateData);
    }

    async updateByFinding(
        where: WhereOptions,
        updateData: Partial<Attributes<SystemRole>>,
        returning: boolean = false,
    ) {
        return await this.SystemRoleModel.update(updateData, { where, returning });
    }
}
