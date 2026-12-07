import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { FinancialMessagesOrderRepository } from '../repositories/order.repository.ts';
import * as OrderType from '../types/order.types.ts';
import { Order } from '../models/order.model.ts';

@Injectable()
export class FinancialMessagesOrderService {
	constructor(
		private readonly FinancialMessagesOrderRepository: FinancialMessagesOrderRepository,
	) {}

	async createMessage(
		dto: OrderType.OrderCreateServiceParamsDto,
	): Promise<OrderType.OrderCreateServiceMetaDto> {
		// Получить ID организации через сервис организаций, если не нашел, выбросить HttpException
		const tempOrganizationId = 0;

		// Найти филиал по ID через сервис филиалов, если не нашел, выбросить HttpException
		// Если есть ID сотрудника, найти его через сервис сотрудников, если не нашел, выбросить HttpException

		if (!dto.isAuto && !dto.senderEmployee)
			throw new HttpException(
				'Need employee id for not auto messages',
				HttpStatus.BAD_REQUEST,
			);

		const newMessage = await this.FinancialMessagesOrderRepository.create({
			...dto,
			organizationId: tempOrganizationId,
			status: OrderType.OrderStatus.SENT,
		});

		return {
			context: `Financial Message from Order with id ${newMessage.id ?? 'UNDEFINED'} has been created`,
			container: newMessage,
		};
	}

	async setStatusSent(
		dto: OrderType.OrderSetStatusServiceParamsDto,
	): Promise<OrderType.OrderSetStatusServiceMetaDto> {
		const foundMessage = await this.FinancialMessagesOrderRepository.getByPk(dto.messageId);

		if (!foundMessage)
			throw new HttpException('Financial message undefined', HttpStatus.NOT_FOUND);
		// Найти сотрудника по ID через сервис сотрудников, если не нашел, выбросить HttpException

		const conditionCheck =
			foundMessage.status !== OrderType.OrderStatus.IN_PROCESS && !dto.force;

		const newStatus = OrderType.OrderStatus.SENT;

		if (conditionCheck)
			throw new HttpException(
				`Status SENT can only be set from status IN PROCESS`,
				HttpStatus.CONFLICT,
			);
		else
			await this.FinancialMessagesOrderRepository.updateByInstance(foundMessage, {
				status: newStatus,
			});
		// добавить в историю статусов запись

		return {
			context: `Status of Financial Message with id ${dto.messageId} has been changed to SENT by employee with id ${dto.executerId}`,
		};
	}

	async setStatusInProcess(
		dto: OrderType.OrderSetStatusServiceParamsDto,
	): Promise<OrderType.OrderSetStatusServiceMetaDto> {
		const foundMessage = await this.FinancialMessagesOrderRepository.getByPk(dto.messageId);

		if (!foundMessage)
			throw new HttpException('Financial message undefined', HttpStatus.NOT_FOUND);
		// Найти сотрудника по ID через сервис сотрудников, если не нашел, выбросить HttpException

		const conditionCheck = foundMessage.status !== OrderType.OrderStatus.SENT && !dto.force;

		const newStatus = OrderType.OrderStatus.IN_PROCESS;

		if (conditionCheck)
			throw new HttpException(
				`Status IN PROCESS can only be set from status SENT`,
				HttpStatus.CONFLICT,
			);
		else
			await this.FinancialMessagesOrderRepository.updateByInstance(foundMessage, {
				status: newStatus,
			});
		// добавить в историю статусов запись

		return {
			context: `Status of Financial Message with id ${dto.messageId} has been changed to IN PROCESS by employee with id ${dto.executerId}`,
		};
	}

	async setStatusExecuted(
		dto: OrderType.OrderSetStatusServiceParamsDto,
	): Promise<OrderType.OrderSetStatusServiceMetaDto> {
		const foundMessage = await this.FinancialMessagesOrderRepository.getByPk(dto.messageId);

		if (!foundMessage)
			throw new HttpException('Financial message undefined', HttpStatus.NOT_FOUND);
		// Найти сотрудника по ID через сервис сотрудников, если не нашел, выбросить HttpException

		const conditionCheck =
			foundMessage.status !== OrderType.OrderStatus.IN_PROCESS && !dto.force;

		const newStatus = OrderType.OrderStatus.EXECUTED;

		if (conditionCheck)
			throw new HttpException(
				`Status EXECUTED can only be set from status IN PROCESS`,
				HttpStatus.CONFLICT,
			);
		else
			await this.FinancialMessagesOrderRepository.updateByInstance(foundMessage, {
				status: newStatus,
			});
		// добавить в историю статусов запись

		return {
			context: `Status of Financial Message with id ${dto.messageId} has been changed to EXECUTED by employee with id ${dto.executerId}`,
		};
	}

	async setStatusRefuse(
		dto: OrderType.OrderSetStatusServiceParamsDto,
	): Promise<OrderType.OrderSetStatusServiceMetaDto> {
		const foundMessage = await this.FinancialMessagesOrderRepository.getByPk(dto.messageId);

		if (!foundMessage)
			throw new HttpException('Financial message undefined', HttpStatus.NOT_FOUND);
		// Найти сотрудника по ID через сервис сотрудников, если не нашел, выбросить HttpException

		const conditionCheck =
			foundMessage.status !== OrderType.OrderStatus.SENT &&
			foundMessage.status !== OrderType.OrderStatus.IN_PROCESS &&
			!dto.force;

		const newStatus = OrderType.OrderStatus.REFUSE;

		if (conditionCheck)
			throw new HttpException(
				`Status REFUSE can only be set from status SENT or IN PROCESS`,
				HttpStatus.CONFLICT,
			);
		else
			await this.FinancialMessagesOrderRepository.updateByInstance(foundMessage, {
				status: newStatus,
			});
		// добавить в историю статусов запись

		return {
			context: `Status of Financial Message with id ${dto.messageId} has been changed to REFUSE by employee with id ${dto.executerId}`,
		};
	}

	async setStatusCancel(
		dto: OrderType.OrderSetStatusServiceParamsDto,
	): Promise<OrderType.OrderSetStatusServiceMetaDto> {
		const foundMessage = await this.FinancialMessagesOrderRepository.getByPk(dto.messageId);

		if (!foundMessage)
			throw new HttpException('Financial message undefined', HttpStatus.NOT_FOUND);
		// Найти сотрудника по ID через сервис сотрудников, если не нашел, выбросить HttpException

		const newStatus = OrderType.OrderStatus.CANCEL;
		await this.FinancialMessagesOrderRepository.updateByInstance(foundMessage, {
			status: newStatus,
		});

		// добавить в историю статусов запись

		return {
			context: `Status of Financial Message with id ${dto.messageId} has been changed to CANCEL by employee with id ${dto.executerId}`,
		};
	}

	async getAll(
		dto: OrderType.OrderGetAllServiceParamsDto,
	): Promise<OrderType.OrderGetAllServiceMetaDto> {
		if (dto.limit > 200 && !dto.force)
			throw new HttpException('Limit is too big', HttpStatus.BAD_REQUEST);

		const by = dto.by ?? 'org';
		let foundMessages: Order[];

		// Найти сотрудника, а так же организацию или филиал по ID через их сервисы, если нет, то выбросить HttpException

		switch (by) {
			case 'branch':
				foundMessages = await this.FinancialMessagesOrderRepository.getAllPagination(
					dto.limit,
					dto.offset,
					[['createdAt', 'DESC']],
					{ branchId: dto.subjectId },
				);
				break;
			case 'org':
				foundMessages = await this.FinancialMessagesOrderRepository.getAllPagination(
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
		dto: OrderType.OrderGetOneServiceParamsDto,
	): Promise<OrderType.OrderGetOneServiceMetaDto> {
		const by = dto.by ?? 'id';
		let foundMessage: Order | null;

		// Найти сотрудника по ID через их сервисы, если нет, то выбросить HttpException

		switch (by) {
			case 'id':
				foundMessage = await this.FinancialMessagesOrderRepository.getByPk(dto.subjectId);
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
