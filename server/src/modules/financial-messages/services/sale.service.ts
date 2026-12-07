import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { FinancialMessagesSaleRepository } from '../repositories/sale.repository.ts';
import * as SaleType from '../types/sale.types.ts';
import { Sale } from '../models/sale.model.ts';

@Injectable()
export class FinancialMessagesSaleService {
	constructor(
		private readonly FinancialMessagesSaleRepository: FinancialMessagesSaleRepository,
	) {}

	async createMessage(
		dto: SaleType.SaleCreateServiceParamsDto,
	): Promise<SaleType.SaleCreateServiceMetaDto> {
		// Получить ID организации через сервис организаций, если не нашел, выбросить HttpException
		const tempOrganizationId = 0;

		// Найти филиал по ID через сервис филиалов, если не нашел, выбросить HttpException
		// Если есть ID сотрудника, найти его через сервис сотрудников, если не нашел, выбросить HttpException

		if (!dto.isAuto && !dto.senderEmployee)
			throw new HttpException(
				'Need employee id for not auto messages',
				HttpStatus.BAD_REQUEST,
			);

		const newMessage = await this.FinancialMessagesSaleRepository.create({
			...dto,
			organizationId: tempOrganizationId,
			status: SaleType.SaleStatus.SENT,
		});

		return {
			context: `Financial Message from Sale with id ${newMessage.id ?? 'UNDEFINED'} has been created`,
			container: newMessage,
		};
	}

	async setStatusSent(
		dto: SaleType.SaleSetStatusServiceParamsDto,
	): Promise<SaleType.SaleSetStatusServiceMetaDto> {
		const foundMessage = await this.FinancialMessagesSaleRepository.getByPk(dto.messageId);

		if (!foundMessage)
			throw new HttpException('Financial message undefined', HttpStatus.NOT_FOUND);
		// Найти сотрудника по ID через сервис сотрудников, если не нашел, выбросить HttpException

		const conditionCheck = foundMessage.status !== SaleType.SaleStatus.IN_PROCESS && !dto.force;

		const newStatus = SaleType.SaleStatus.SENT;

		if (conditionCheck)
			throw new HttpException(
				`Status SENT can only be set from status IN PROCESS`,
				HttpStatus.CONFLICT,
			);
		else
			await this.FinancialMessagesSaleRepository.updateByInstance(foundMessage, {
				status: newStatus,
			});
		// добавить в историю статусов запись

		return {
			context: `Status of Financial Message with id ${dto.messageId} has been changed to SENT by employee with id ${dto.executerId}`,
		};
	}

	async setStatusInProcess(
		dto: SaleType.SaleSetStatusServiceParamsDto,
	): Promise<SaleType.SaleSetStatusServiceMetaDto> {
		const foundMessage = await this.FinancialMessagesSaleRepository.getByPk(dto.messageId);

		if (!foundMessage)
			throw new HttpException('Financial message undefined', HttpStatus.NOT_FOUND);
		// Найти сотрудника по ID через сервис сотрудников, если не нашел, выбросить HttpException

		const conditionCheck = foundMessage.status !== SaleType.SaleStatus.SENT && !dto.force;

		const newStatus = SaleType.SaleStatus.IN_PROCESS;

		if (conditionCheck)
			throw new HttpException(
				`Status IN PROCESS can only be set from status SENT`,
				HttpStatus.CONFLICT,
			);
		else
			await this.FinancialMessagesSaleRepository.updateByInstance(foundMessage, {
				status: newStatus,
			});
		// добавить в историю статусов запись

		return {
			context: `Status of Financial Message with id ${dto.messageId} has been changed to IN PROCESS by employee with id ${dto.executerId}`,
		};
	}

	async setStatusExecuted(
		dto: SaleType.SaleSetStatusServiceParamsDto,
	): Promise<SaleType.SaleSetStatusServiceMetaDto> {
		const foundMessage = await this.FinancialMessagesSaleRepository.getByPk(dto.messageId);

		if (!foundMessage)
			throw new HttpException('Financial message undefined', HttpStatus.NOT_FOUND);
		// Найти сотрудника по ID через сервис сотрудников, если не нашел, выбросить HttpException

		const conditionCheck = foundMessage.status !== SaleType.SaleStatus.IN_PROCESS && !dto.force;

		const newStatus = SaleType.SaleStatus.EXECUTED;

		if (conditionCheck)
			throw new HttpException(
				`Status EXECUTED can only be set from status IN PROCESS`,
				HttpStatus.CONFLICT,
			);
		else
			await this.FinancialMessagesSaleRepository.updateByInstance(foundMessage, {
				status: newStatus,
			});
		// добавить в историю статусов запись

		return {
			context: `Status of Financial Message with id ${dto.messageId} has been changed to EXECUTED by employee with id ${dto.executerId}`,
		};
	}

	async setStatusRefuse(
		dto: SaleType.SaleSetStatusServiceParamsDto,
	): Promise<SaleType.SaleSetStatusServiceMetaDto> {
		const foundMessage = await this.FinancialMessagesSaleRepository.getByPk(dto.messageId);

		if (!foundMessage)
			throw new HttpException('Financial message undefined', HttpStatus.NOT_FOUND);
		// Найти сотрудника по ID через сервис сотрудников, если не нашел, выбросить HttpException

		const conditionCheck =
			foundMessage.status !== SaleType.SaleStatus.SENT &&
			foundMessage.status !== SaleType.SaleStatus.IN_PROCESS &&
			!dto.force;

		const newStatus = SaleType.SaleStatus.REFUSE;

		if (conditionCheck)
			throw new HttpException(
				`Status REFUSE can only be set from status SENT or IN PROCESS`,
				HttpStatus.CONFLICT,
			);
		else
			await this.FinancialMessagesSaleRepository.updateByInstance(foundMessage, {
				status: newStatus,
			});
		// добавить в историю статусов запись

		return {
			context: `Status of Financial Message with id ${dto.messageId} has been changed to REFUSE by employee with id ${dto.executerId}`,
		};
	}

	async setStatusCancel(
		dto: SaleType.SaleSetStatusServiceParamsDto,
	): Promise<SaleType.SaleSetStatusServiceMetaDto> {
		const foundMessage = await this.FinancialMessagesSaleRepository.getByPk(dto.messageId);

		if (!foundMessage)
			throw new HttpException('Financial message undefined', HttpStatus.NOT_FOUND);
		// Найти сотрудника по ID через сервис сотрудников, если не нашел, выбросить HttpException

		const newStatus = SaleType.SaleStatus.CANCEL;
		await this.FinancialMessagesSaleRepository.updateByInstance(foundMessage, {
			status: newStatus,
		});

		// добавить в историю статусов запись

		return {
			context: `Status of Financial Message with id ${dto.messageId} has been changed to CANCEL by employee with id ${dto.executerId}`,
		};
	}

	async getAll(
		dto: SaleType.SaleGetAllServiceParamsDto,
	): Promise<SaleType.SaleGetAllServiceMetaDto> {
		if (dto.limit > 200 && !dto.force)
			throw new HttpException('Limit is too big', HttpStatus.BAD_REQUEST);

		const by = dto.by ?? 'org';
		let foundMessages: Sale[];

		// Найти сотрудника, а так же организацию или филиал по ID через их сервисы, если нет, то выбросить HttpException

		switch (by) {
			case 'branch':
				foundMessages = await this.FinancialMessagesSaleRepository.getAllPagination(
					dto.limit,
					dto.offset,
					[['createdAt', 'DESC']],
					{ branchId: dto.subjectId },
				);
				break;
			case 'org':
				foundMessages = await this.FinancialMessagesSaleRepository.getAllPagination(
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
		dto: SaleType.SaleGetOneServiceParamsDto,
	): Promise<SaleType.SaleGetOneServiceMetaDto> {
		const by = dto.by ?? 'id';
		let foundMessage: Sale | null;

		// Найти сотрудника по ID через их сервисы, если нет, то выбросить HttpException

		switch (by) {
			case 'id':
				foundMessage = await this.FinancialMessagesSaleRepository.getByPk(dto.subjectId);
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
