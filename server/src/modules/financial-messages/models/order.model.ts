import { Column, DataType, Model, Table } from 'sequelize-typescript';
import * as OrderTypes from '../types/order.types.ts';

@Table({ tableName: 'financial_messages_order' })
export class Order extends Model<Order, OrderTypes.OrderCreationAttrs> {
	@Column({ type: DataType.INTEGER, allowNull: false })
	declare organizationId: number;

	@Column({ type: DataType.INTEGER, allowNull: false })
	declare branchId: number;

	@Column({ type: DataType.STRING, allowNull: false })
	declare reason: OrderTypes.OrderReason;

	@Column({ type: DataType.INTEGER, allowNull: false })
	declare paymentAmount: number;

	@Column({ type: DataType.BOOLEAN, allowNull: false })
	declare isAuto: boolean;

	@Column({ type: DataType.INTEGER, allowNull: true })
	declare senderEmployee: number | null;

	@Column({ type: DataType.STRING, allowNull: false })
	declare status: OrderTypes.OrderStatus;

	@Column({ type: DataType.STRING, allowNull: true })
	declare comment: string | null;
}
