import { Column, DataType, Model, Table } from 'sequelize-typescript';
import * as SystemRoleTypes from '../types/systemRole.types.ts';

@Table({ tableName: 'rbac_system_roles' })
export class SystemRole extends Model<SystemRole, SystemRoleTypes.SystemRoleCreationAttrs> {
    @Column({ type: DataType.INTEGER, autoIncrement: true, primaryKey: true })
    declare id: number;

    @Column({ type: DataType.BOOLEAN, allowNull: false, defaultValue: true })
    declare isActive: boolean;

    @Column({ type: DataType.STRING, allowNull: false })
    declare name: string;

    @Column({ type: DataType.INTEGER, allowNull: false })
    declare level: number;

    @Column({ type: DataType.STRING(7), allowNull: true })
    declare color: string;

    @Column({ type: DataType.STRING, allowNull: true })
    declare description: string;
}
