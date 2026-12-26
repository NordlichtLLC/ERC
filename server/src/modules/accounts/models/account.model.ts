import { Column, DataType, Model, Table } from 'sequelize-typescript';
import * as AccountTypes from '../types/account.types.ts';

@Table({ tableName: 'accounts' })
export class Account extends Model<Account, AccountTypes.AccountCreationAttrs> {
	@Column({ type: DataType.INTEGER, autoIncrement: true, primaryKey: true })
	declare id: number;

	@Column({ type: DataType.STRING, allowNull: false })
	declare email: string;

	@Column({ type: DataType.STRING, allowNull: false })
	declare name: string;

	@Column({ type: DataType.STRING, allowNull: false })
	declare password: string;

	@Column({ type: DataType.DATEONLY, allowNull: false })
	declare birthDate: string;

	@Column({ type: DataType.STRING, allowNull: false })
	declare type: AccountTypes.AccountType;

	@Column({ type: DataType.BOOLEAN, allowNull: false, defaultValue: false })
	declare isBlocked: boolean;
}
