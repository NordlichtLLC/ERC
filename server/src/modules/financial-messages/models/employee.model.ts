import { Column, DataType, Model, Table } from 'sequelize-typescript';
import * as EmployeeTypes from '../types/employee.types.ts';

@Table({ tableName: 'financial_messages_employee' })
export class Employee extends Model<Employee, EmployeeTypes.EmployeeCreationAttrs> {
	@Column({ type: DataType.INTEGER, allowNull: false })
	declare organizationId: number;

	@Column({ type: DataType.INTEGER, allowNull: false })
	declare branchId: number;

	@Column({ type: DataType.STRING, allowNull: false })
	declare reason: EmployeeTypes.EmployeeReason;

	@Column({ type: DataType.INTEGER, allowNull: false })
	declare paymentAmount: number;

	@Column({ type: DataType.BOOLEAN, allowNull: false })
	declare isAuto: boolean;

	@Column({ type: DataType.INTEGER, allowNull: true })
	declare senderEmployee: number | null;

	@Column({ type: DataType.STRING, allowNull: false })
	declare status: EmployeeTypes.EmployeeStatus;

	@Column({ type: DataType.STRING, allowNull: true })
	declare comment: string | null;
}
