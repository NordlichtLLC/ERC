import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { FinancialMessagesEmployeeRepository } from '../repositories/employee.repository.ts';
import * as EmployeeType from '../types/employee.types.ts';
import { Employee } from '../models/employee.model.ts';

@Injectable()
export class FinancialMessagesEmployeeService {
	constructor(
		private readonly FinancialMessagesEmployeeRepository: FinancialMessagesEmployeeRepository,
	) {}

	async createMessage(
		dto: EmployeeType.EmployeeCreateServiceParamsDto,
	): Promise<EmployeeType.EmployeeCreateServiceMetaDto> {
		// Получить ID организации через сервис организаций, если не нашел, выбросить HttpException
		const tempOrganizationId = 0;

		// Найти филиал по ID через сервис филиалов, если не нашел, выбросить HttpException
		// Если есть ID сотрудника, найти его через сервис сотрудников, если не нашел, выбросить HttpException

		if (!dto.isAuto && !dto.senderEmployee)
			throw new HttpException(
				'Need employee id for not auto messages',
				HttpStatus.BAD_REQUEST,
			);

		const newMessage = await this.FinancialMessagesEmployeeRepository.create({
			...dto,
			organizationId: tempOrganizationId,
			status: EmployeeType.EmployeeStatus.SENT,
		});

		return {
			context: `Financial Message from Employee with id ${newMessage.id ?? 'UNDEFINED'} has been created`,
			container: newMessage,
		};
	}

	async setStatusSent(
		dto: EmployeeType.EmployeeSetStatusServiceParamsDto,
	): Promise<EmployeeType.EmployeeSetStatusServiceMetaDto> {
		const foundMessage = await this.FinancialMessagesEmployeeRepository.getByPk(dto.messageId);

		if (!foundMessage)
			throw new HttpException('Financial message undefined', HttpStatus.NOT_FOUND);
		// Найти сотрудника по ID через сервис сотрудников, если не нашел, выбросить HttpException

		const conditionCheck =
			foundMessage.status !== EmployeeType.EmployeeStatus.IN_PROCESS && !dto.force;

		const newStatus = EmployeeType.EmployeeStatus.SENT;

		if (conditionCheck)
			throw new HttpException(
				`Status SENT can only be set from status IN PROCESS`,
				HttpStatus.CONFLICT,
			);
		else
			await this.FinancialMessagesEmployeeRepository.updateByInstance(foundMessage, {
				status: newStatus,
			});
		// добавить в историю статусов запись

		return {
			context: `Status of Financial Message with id ${dto.messageId} has been changed to SENT by employee with id ${dto.executerId}`,
		};
	}

	async setStatusInProcess(
		dto: EmployeeType.EmployeeSetStatusServiceParamsDto,
	): Promise<EmployeeType.EmployeeSetStatusServiceMetaDto> {
		const foundMessage = await this.FinancialMessagesEmployeeRepository.getByPk(dto.messageId);

		if (!foundMessage)
			throw new HttpException('Financial message undefined', HttpStatus.NOT_FOUND);
		// Найти сотрудника по ID через сервис сотрудников, если не нашел, выбросить HttpException

		const conditionCheck =
			foundMessage.status !== EmployeeType.EmployeeStatus.SENT && !dto.force;

		const newStatus = EmployeeType.EmployeeStatus.IN_PROCESS;

		if (conditionCheck)
			throw new HttpException(
				`Status IN PROCESS can only be set from status SENT`,
				HttpStatus.CONFLICT,
			);
		else
			await this.FinancialMessagesEmployeeRepository.updateByInstance(foundMessage, {
				status: newStatus,
			});
		// добавить в историю статусов запись

		return {
			context: `Status of Financial Message with id ${dto.messageId} has been changed to IN PROCESS by employee with id ${dto.executerId}`,
		};
	}

	async setStatusExecuted(
		dto: EmployeeType.EmployeeSetStatusServiceParamsDto,
	): Promise<EmployeeType.EmployeeSetStatusServiceMetaDto> {
		const foundMessage = await this.FinancialMessagesEmployeeRepository.getByPk(dto.messageId);

		if (!foundMessage)
			throw new HttpException('Financial message undefined', HttpStatus.NOT_FOUND);
		// Найти сотрудника по ID через сервис сотрудников, если не нашел, выбросить HttpException

		const conditionCheck =
			foundMessage.status !== EmployeeType.EmployeeStatus.IN_PROCESS && !dto.force;

		const newStatus = EmployeeType.EmployeeStatus.EXECUTED;

		if (conditionCheck)
			throw new HttpException(
				`Status EXECUTED can only be set from status IN PROCESS`,
				HttpStatus.CONFLICT,
			);
		else
			await this.FinancialMessagesEmployeeRepository.updateByInstance(foundMessage, {
				status: newStatus,
			});
		// добавить в историю статусов запись

		return {
			context: `Status of Financial Message with id ${dto.messageId} has been changed to EXECUTED by employee with id ${dto.executerId}`,
		};
	}

	async setStatusRefuse(
		dto: EmployeeType.EmployeeSetStatusServiceParamsDto,
	): Promise<EmployeeType.EmployeeSetStatusServiceMetaDto> {
		const foundMessage = await this.FinancialMessagesEmployeeRepository.getByPk(dto.messageId);

		if (!foundMessage)
			throw new HttpException('Financial message undefined', HttpStatus.NOT_FOUND);
		// Найти сотрудника по ID через сервис сотрудников, если не нашел, выбросить HttpException

		const conditionCheck =
			foundMessage.status !== EmployeeType.EmployeeStatus.SENT &&
			foundMessage.status !== EmployeeType.EmployeeStatus.IN_PROCESS &&
			!dto.force;

		const newStatus = EmployeeType.EmployeeStatus.REFUSE;

		if (conditionCheck)
			throw new HttpException(
				`Status REFUSE can only be set from status SENT or IN PROCESS`,
				HttpStatus.CONFLICT,
			);
		else
			await this.FinancialMessagesEmployeeRepository.updateByInstance(foundMessage, {
				status: newStatus,
			});
		// добавить в историю статусов запись

		return {
			context: `Status of Financial Message with id ${dto.messageId} has been changed to REFUSE by employee with id ${dto.executerId}`,
		};
	}

	async setStatusCancel(
		dto: EmployeeType.EmployeeSetStatusServiceParamsDto,
	): Promise<EmployeeType.EmployeeSetStatusServiceMetaDto> {
		const foundMessage = await this.FinancialMessagesEmployeeRepository.getByPk(dto.messageId);

		if (!foundMessage)
			throw new HttpException('Financial message undefined', HttpStatus.NOT_FOUND);
		// Найти сотрудника по ID через сервис сотрудников, если не нашел, выбросить HttpException

		const newStatus = EmployeeType.EmployeeStatus.CANCEL;
		await this.FinancialMessagesEmployeeRepository.updateByInstance(foundMessage, {
			status: newStatus,
		});

		// добавить в историю статусов запись

		return {
			context: `Status of Financial Message with id ${dto.messageId} has been changed to CANCEL by employee with id ${dto.executerId}`,
		};
	}

	async getAll(
		dto: EmployeeType.EmployeeGetAllServiceParamsDto,
	): Promise<EmployeeType.EmployeeGetAllServiceMetaDto> {
		if (dto.limit > 200 && !dto.force)
			throw new HttpException('Limit is too big', HttpStatus.BAD_REQUEST);

		const by = dto.by ?? 'org';
		let foundMessages: Employee[];

		// Найти сотрудника, а так же организацию или филиал по ID через их сервисы, если нет, то выбросить HttpException

		switch (by) {
			case 'branch':
				foundMessages = await this.FinancialMessagesEmployeeRepository.getAllPagination(
					dto.limit,
					dto.offset,
					[['createdAt', 'DESC']],
					{ branchId: dto.subjectId },
				);
				break;
			case 'org':
				foundMessages = await this.FinancialMessagesEmployeeRepository.getAllPagination(
					dto.limit,
					dto.offset,
					[['createdAt', 'DESC']],
					{ organizationId: dto.subjectId },
				);
				break;
			default: {
				throw new HttpException(
					`Unhandled by method in service`,
					HttpStatus.INTERNAL_SERVER_ERROR,
				);
			}
		}

		return {
			context: `${dto.limit} Financial Messages have been retrieved by employee with id ${dto.executerId}`,
			container: foundMessages,
		};
	}

	async getOne(
		dto: EmployeeType.EmployeeGetOneServiceParamsDto,
	): Promise<EmployeeType.EmployeeGetOneServiceMetaDto> {
		const by = dto.by ?? 'id';
		let foundMessage: Employee | null;

		// Найти сотрудника по ID через их сервисы, если нет, то выбросить HttpException

		switch (by) {
			case 'id':
				foundMessage = await this.FinancialMessagesEmployeeRepository.getByPk(
					dto.subjectId,
				);
				break;
			default: {
				throw new HttpException(
					`Unhandled by method in service`,
					HttpStatus.INTERNAL_SERVER_ERROR,
				);
			}
		}

		if (!foundMessage)
			throw new HttpException('Financial message undefined', HttpStatus.NOT_FOUND);

		return {
			context: `Financial Message ${dto.subjectId} has been retrieved by employee with id ${dto.executerId}`,
			container: foundMessage,
		};
	}
}
