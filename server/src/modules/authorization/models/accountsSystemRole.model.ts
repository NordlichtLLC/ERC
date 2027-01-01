import { Column, DataType, Model, Table } from 'sequelize-typescript';
import * as AccountsSystemRoleTypes from '../types/accountsSystemRole.types.ts';

@Table({ tableName: 'rbac_accounts_system_roles' })
export class AccountsSystemRole extends Model<AccountsSystemRole, AccountsSystemRoleTypes.AccountsSystemRoleCreationAttrs> {
    @Column({ type: DataType.INTEGER, autoIncrement: true, primaryKey: true })
    declare id: number;

    @Column({ type: DataType.INTEGER, allowNull: false })
    declare accountId: number;

    @Column({ type: DataType.INTEGER, allowNull: false })
    declare systemRoleId: number;
}
