import { Injectable } from '@nestjs/common';
import { Order } from '../models/order.model.ts';
import { InjectModel } from '@nestjs/sequelize';
import { OrderCreationAttrs } from '../types/order.types.ts';
import { WhereOptions, Attributes, Order as OrderSequelize } from 'sequelize';
import * as OrderTypes from '../types/order.types.ts';

@Injectable()
export class FinancialMessagesOrderRepository {
	constructor(
		@InjectModel(Order)
		private OrderModel: typeof Order,
	) {}

	async create(data: OrderCreationAttrs) {
		return await this.OrderModel.create(data);
	}

	async getAll(where: WhereOptions | null = null) {
		if (where === null) return await this.OrderModel.findAll();
		else return await this.OrderModel.findAll({ where });
	}

	async getAllPagination(
		limit: number,
		offset: number,
		order: OrderSequelize,
		where: WhereOptions | null = null,
	) {
		const paginationOptions = { limit, offset, order };

		if (where === null) return await this.OrderModel.findAll({ ...paginationOptions });
		else return await this.OrderModel.findAll({ where, ...paginationOptions });
	}

	async getByPk(id: number) {
		return await this.OrderModel.findByPk(id);
	}

	async getByOrganizationId(id: number) {
		return await this.OrderModel.findAll({ where: { organizationId: id } });
	}

	async getByBranchId(id: number) {
		return await this.OrderModel.findAll({ where: { branchId: id } });
	}

	async getByStatus(status: OrderTypes.OrderStatus) {
		return await this.OrderModel.findAll({ where: { status } });
	}

	async updateByInstance(orderInstance: Order, updateData: Partial<Attributes<Order>>) {
		return await orderInstance.update(updateData);
	}

	async updateByFinding(
		where: WhereOptions,
		updateData: Partial<Attributes<Order>>,
		returning: boolean = false,
	) {
		return await this.OrderModel.update(updateData, { where, returning });
	}
}
