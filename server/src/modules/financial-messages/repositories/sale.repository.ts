import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { WhereOptions, Attributes, Order as OrderSequelize } from 'sequelize';
import * as SaleTypes from '../types/sale.types.ts';
import { Sale } from '../models/sale.model.ts';

@Injectable()
export class FinancialMessagesSaleRepository {
	constructor(
		@InjectModel(Sale)
		private SaleModel: typeof Sale,
	) {}

	async create(data: SaleTypes.SaleCreationAttrs) {
		return await this.SaleModel.create(data);
	}

	async getAll(where: WhereOptions | null = null) {
		if (where === null) return await this.SaleModel.findAll();
		else return await this.SaleModel.findAll({ where });
	}

	async getAllPagination(
		limit: number,
		offset: number,
		order: OrderSequelize,
		where: WhereOptions | null = null,
	) {
		const paginationOptions = { limit, offset, order };

		if (where === null) return await this.SaleModel.findAll({ ...paginationOptions });
		else return await this.SaleModel.findAll({ where, ...paginationOptions });
	}

	async getByPk(id: number) {
		return await this.SaleModel.findByPk(id);
	}

	async getByOrganizationId(id: number) {
		return await this.SaleModel.findAll({ where: { organizationId: id } });
	}

	async getByBranchId(id: number) {
		return await this.SaleModel.findAll({ where: { branchId: id } });
	}

	async getByStatus(status: SaleTypes.SaleStatus) {
		return await this.SaleModel.findAll({ where: { status } });
	}

	async updateByInstance(saleInstance: Sale, updateData: Partial<Attributes<Sale>>) {
		return await saleInstance.update(updateData);
	}

	async updateByFinding(
		where: WhereOptions,
		updateData: Partial<Attributes<Sale>>,
		returning: boolean = false,
	) {
		return await this.SaleModel.update(updateData, { where, returning });
	}
}
