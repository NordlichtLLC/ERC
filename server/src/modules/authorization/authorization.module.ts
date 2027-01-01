import { Module } from '@nestjs/common';
import { SystemRole } from './models/systemRole.model.ts';
import { SequelizeModule } from '@nestjs/sequelize';
import { AccountsSystemRole } from './models/accountsSystemRole.model.ts';
import { AccountsSystemRolesRepository } from './repositories/accountsSystemRole.repository.ts';
import { SystemRolesRepository } from './repositories/systemRole.repository.ts';
import { AccountsSystemRoleController } from './controllers/accountsSystemRole.controller.ts';
import { SystemRoleController } from './controllers/systemRole.controller.ts';
import { AccountsSystemRolesService } from './services/accountsSystemRole.service.ts';
import { SystemRolesService } from './services/systemRole.service.ts';

@Module({
    imports: [SequelizeModule.forFeature([SystemRole, AccountsSystemRole])],
    controllers: [SystemRoleController, AccountsSystemRoleController],
    providers: [SystemRolesRepository, AccountsSystemRolesRepository, SystemRolesService, AccountsSystemRolesService],
    exports: [],
})
export class AuthorizationModule {}
