import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { WhereOptions, Attributes, Order as OrderSequelize } from 'sequelize';
import * as EmployeeTypes from '../types/employee.types.ts';
import { Employee } from '../models/employee.model.ts';

@Injectable()
export class FinancialMessagesEmployeeRepository {
	constructor(
		@InjectModel(Employee)
		private EmployeeModel: typeof Employee,
	) {}

	async create(data: EmployeeTypes.EmployeeCreationAttrs) {
		return await this.EmployeeModel.create(data);
	}

	async getAll(where: WhereOptions | null = null) {
		if (where === null) return await this.EmployeeModel.findAll();
		else return await this.EmployeeModel.findAll({ where });
	}

	async getAllPagination(
		limit: number,
		offset: number,
		order: OrderSequelize,
		where: WhereOptions | null = null,
	) {
		const paginationOptions = { limit, offset, order };

		if (where === null) return await this.EmployeeModel.findAll({ ...paginationOptions });
		else return await this.EmployeeModel.findAll({ where, ...paginationOptions });
	}

	async getByPk(id: number) {
		return await this.EmployeeModel.findByPk(id);
	}

	async getByOrganizationId(id: number) {
		return await this.EmployeeModel.findAll({ where: { organizationId: id } });
	}

	async getByBranchId(id: number) {
		return await this.EmployeeModel.findAll({ where: { branchId: id } });
	}

	async getByStatus(status: EmployeeTypes.EmployeeStatus) {
		return await this.EmployeeModel.findAll({ where: { status } });
	}

	async updateByInstance(employeeInstance: Employee, updateData: Partial<Attributes<Employee>>) {
		return await employeeInstance.update(updateData);
	}

	async updateByFinding(
		where: WhereOptions,
		updateData: Partial<Attributes<Employee>>,
		returning: boolean = false,
	) {
		return await this.EmployeeModel.update(updateData, { where, returning });
	}
}
