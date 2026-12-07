import { Column, DataType, Model, Table } from 'sequelize-typescript';
import * as SaleTypes from '../types/sale.types.ts';

@Table({ tableName: 'financial_messages_Sales' })
export class Sale extends Model<Sale, SaleTypes.SaleCreationAttrs> {
	@Column({ type: DataType.INTEGER, allowNull: false })
	declare organizationId: number;

	@Column({ type: DataType.INTEGER, allowNull: false })
	declare branchId: number;

	@Column({ type: DataType.STRING, allowNull: false })
	declare reason: SaleTypes.SaleReason;

	@Column({ type: DataType.INTEGER, allowNull: false })
	declare paymentAmount: number;

	@Column({ type: DataType.BOOLEAN, allowNull: false })
	declare isAuto: boolean;

	@Column({ type: DataType.INTEGER, allowNull: true })
	declare senderEmployee: number | null;

	@Column({ type: DataType.STRING, allowNull: false })
	declare status: SaleTypes.SaleStatus;

	@Column({ type: DataType.STRING, allowNull: true })
	declare comment: string | null;
}
