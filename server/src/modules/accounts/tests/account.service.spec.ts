// Basic return - context


import { jest, describe, it, expect, beforeEach, afterEach } from '@jest/globals';
import { Test } from '@nestjs/testing';
import type { TestingModule } from '@nestjs/testing';
import { AccountsRepository } from '../repositories/account.repository.ts';
import { RedisService, Type as RedisKeyType } from '../../../common/redis/redis.service.ts';
import { MailService } from '../../../common/mail/mail.service.ts';
import * as AccountTypes from '../types/account.types.ts';
import * as DTO from '../dto/account.dto.ts'
import { mock } from 'jest-mock-extended';
import { TestUtils } from '../../../utils/testUtils.ts';
import { HttpException, HttpStatus } from '@nestjs/common';
import { Redis } from 'ioredis';

import { AccountsService } from '../services/account.service.ts';
import { cryptoWrapper } from '../../../utils/cryptoWrapper.ts';

const mockAccountRepository = jest.mocked(mock<AccountsRepository>());
// const mockRandomUUID = mockFn<typeof RandomUUID.get>();
const mockMailService = jest.mocked(mock<MailService>());
const mockRedisClient = jest.mocked(mock<Redis>());

const mockRedisService = jest.mocked(mock<RedisService>({
    getClient: () => mockRedisClient,
}));

// const mockRedisKeyType = jest.mocked(mock<RedisKeyType>());

describe('AccountsService', () => {
	let service: AccountsService;
	let module: TestingModule;

	beforeEach(async () => {
        process.env.CLIENT_HOST = 'localhost';
        process.env.CLIENT_PORT = '5173';
        process.env.CLIENT_PROTOCOL = 'http';

		module = await Test.createTestingModule({
			providers: [
				AccountsService,
				{
					provide: RedisService,
					useValue: mockRedisService,
				},
				{
					provide: AccountsRepository,
					useValue: mockAccountRepository,
				},
				{
					provide: MailService,
					useValue: mockMailService,
				},
			],
		}).compile();

		service = module.get<AccountsService>(AccountsService);
	});

	afterEach(async () => {
		jest.clearAllMocks();
		await module.close();
	});

	describe('setInfo', () => {
		it('should return basic return', async () => {
			const dto: AccountTypes.AccountSetInfoServiceParamsDto = TestUtils.accountTests.DTOFactory({
				accountId: 1,
				accountType: AccountTypes.AccountType.OTHER,
				birthDate: '2008-04-02',
				name: 'New Test name',
			});

			const initAccount = TestUtils.accountTests.dataFactory({ id: dto.accountId });
			const initAccountMocked = TestUtils.accountTests.dataFactory().toMock();
			const updatedAccountMocked = initAccount.updateData().toMock();

			mockAccountRepository.getByPk.mockResolvedValueOnce(initAccountMocked);
			mockAccountRepository.updateByInstance.mockResolvedValueOnce(updatedAccountMocked);

			const result = await service.setInfo(dto);

			expect(mockAccountRepository.getByPk).toHaveBeenCalledWith(dto.accountId);

			expect(mockAccountRepository.updateByInstance).toHaveBeenCalledWith(initAccountMocked, {
				name: dto.name,
				birthDate: dto.birthDate,
				type: dto.accountType,
			});

			expect(result).toEqual({ context: 'Account with ID 1 has changed its info' });
		});

		it('should return not found exception: Account undefined', async () => {
			const dto: AccountTypes.AccountSetInfoServiceParamsDto = TestUtils.accountTests.DTOFactory({
				accountId: 2,
				accountType: AccountTypes.AccountType.OTHER,
				birthDate: '2008-04-02',
				name: 'New Test name',
			});

			mockAccountRepository.getByPk.mockResolvedValueOnce(null);

			await expect(service.setInfo(dto)).rejects.toThrow(
				new HttpException('Account undefined', HttpStatus.NOT_FOUND),
			);

			expect(mockAccountRepository.getByPk).toHaveBeenCalledWith(dto.accountId);
			expect(mockAccountRepository.updateByInstance).not.toHaveBeenCalled();
		});

		// it('should return internal server error exception', async () => {
		// 	const dto: AccountTypes.AccountSetInfoServiceParamsDto = TestUtils.accountTests.DTOFactory({
		// 		accountId: 1,
		// 		accountType: AccountTypes.AccountType.OTHER,
		// 		birthDate: '2008-04-02',
		// 		name: 'New Test name',
		// 	});

		// 	const initAccountMocked = TestUtils.accountTests.dataFactory().toMock();

		// 	mockAccountRepository.getByPk.mockResolvedValueOnce(initAccountMocked);
		// 	mockAccountRepository.updateByInstance.mockRejectedValue(new Error('Update failed'));

		// 	await expect(service.setInfo(dto)).rejects.toThrow('Update failed');

		// 	expect(mockAccountRepository.getByPk).toHaveBeenCalledWith(dto.accountId);
		// 	expect(mockAccountRepository.updateByInstance).toHaveBeenCalledWith(initAccountMocked, {
		// 		name: dto.name,
		// 		birthDate: dto.birthDate,
		// 		type: dto.accountType,
		// 	});
		// });
	});

	describe('getOne', () => {
		type AccountHiddenInfoCase = {
			hiddenInfo: NonNullable<AccountTypes.AccountGetOneServiceParamsDto['hiddenInfo']>;
		};

        const commonDtoData = {
            executerId: 1,
            subjectId: 2,
            by: 'id',
        } as const

		const AccountHiddenInfoCases: AccountHiddenInfoCase[] = [
			{
				hiddenInfo: { isBlocked: false, password: true },
			},
			{
				hiddenInfo: { isBlocked: true, password: true },
			},
			{
				hiddenInfo: { isBlocked: true, password: false },
			},
			{
				hiddenInfo: { isBlocked: false, password: false },
			},
		];

        const dtoGenerate = (hiddenInfo: AccountHiddenInfoCase['hiddenInfo']): AccountTypes.AccountGetOneServiceParamsDto => {
            return {
                ...commonDtoData,
                hiddenInfo
            }
        }

		it.each(AccountHiddenInfoCases)(
			'should return basic return and container of data',
			async ({ hiddenInfo }) => {
                const dto = TestUtils.accountTests.DTOFactory(dtoGenerate(hiddenInfo))

				const foundAccount = TestUtils.accountTests.dataFactory({ id: dto.subjectId });
				const foundAccountMocked = foundAccount.toMock();

				mockAccountRepository.getByPk.mockResolvedValueOnce(foundAccountMocked);

				const fileds = TestUtils.accountTests.optionalFieldsFactory(
					{
						email: foundAccountMocked.email,
						name: foundAccountMocked.name,
						birthDate: foundAccountMocked.birthDate,
						type: foundAccountMocked.type,
						password: foundAccountMocked.password,
						isBlocked: foundAccountMocked.isBlocked,
					},
					['password', 'isBlocked'],
				);

				const optionalFields = fileds.getFieldsWithOptions({
					password: hiddenInfo?.password ?? false,
					isBlocked: hiddenInfo?.isBlocked ?? false,
				});

				const result = await service.getOne(dto);

				expect(result).toEqual({
					context: 'Account 2 has been retrieved by user with id 1',
					container: {
						...fileds.getFields(),
						...optionalFields,
					},
				});

				expect(mockAccountRepository.getByPk).toHaveBeenCalledWith(dto.subjectId);
			},
		);


		it.each(AccountHiddenInfoCases)(
			'should return not found exception: Account undefined',
			async ({ hiddenInfo }) => {
				const dto = TestUtils.accountTests.DTOFactory(dtoGenerate(hiddenInfo))

				mockAccountRepository.getByPk.mockResolvedValueOnce(null);

				await expect(service.getOne(dto)).rejects.toThrow(
					new HttpException('Account undefined', HttpStatus.NOT_FOUND),
				);

				expect(mockAccountRepository.getByPk).toHaveBeenCalledWith(dto.subjectId);
			},
		);
	});

    describe('delete', () => {
        const dto: AccountTypes.AccountDeleteServiceParamsDto = TestUtils.accountTests.DTOFactory({
            accountId: 1,
            executerId: 2
        });

        it('should return basic return', async () => {
            const account = TestUtils.accountTests.dataFactory({ id: dto.accountId });
            const accountMocked = account.toMock();

            mockAccountRepository.getByPk.mockResolvedValueOnce(accountMocked);

            const result = await service.delete(dto);
            
            expect(mockAccountRepository.getByPk).toHaveBeenCalledWith(dto.accountId);
            expect(mockAccountRepository.deleteByInstance).toHaveBeenCalledWith(accountMocked);
            expect(result).toEqual({ context: 'Account 1 has been deleted by user with id 2' })
        })


        it('should return not found exception: Account undefined', async () => {
            mockAccountRepository.getByPk.mockResolvedValueOnce(null);

            await expect(service.delete(dto)).rejects.toThrow(
                new HttpException('Account undefined', HttpStatus.NOT_FOUND)
            );

            expect(mockAccountRepository.getByPk).toHaveBeenCalledWith(dto.accountId);
            expect(mockAccountRepository.deleteByInstance).not.toHaveBeenCalled();
        })
    })

    describe('setBlockStatus', () => {
        type OptionalInfoCase = {
			reason?: string;
            blockStatus: boolean;
		};

        const optionalInfoCases: OptionalInfoCase[] = [
            { blockStatus: true },
            { blockStatus: false },
            { blockStatus: true, reason: 'Test reason' },
            { blockStatus: false, reason: 'Test reason' },
        ];

        const commonDtoData = {
            accountId: 1,
            executerId: 2
        } as const;

        const dtoGenerate = (optionalInfo: OptionalInfoCase): AccountTypes.AccountSetBlockServiceParamsDto => {
            return {
                ...commonDtoData,
                ...optionalInfo
            }
        }

        it.each(optionalInfoCases)('should return basic return', async (optionalInfoCases) => {
            const dto = TestUtils.accountTests.DTOFactory(dtoGenerate(optionalInfoCases));

            const initAccount = TestUtils.accountTests.dataFactory({ id: dto.accountId, isBlocked: !optionalInfoCases.blockStatus });
            const initAccountMocked = initAccount.toMock();
            const updatedAccountMocked = initAccount.updateData({ isBlocked: optionalInfoCases.blockStatus }).toMock();

            mockAccountRepository.getByPk.mockResolvedValueOnce(initAccountMocked);
            mockAccountRepository.updateByInstance.mockResolvedValueOnce(updatedAccountMocked);

            const result = await service.setBlockStatus(dto);

            expect(mockAccountRepository.getByPk).toHaveBeenCalledWith(dto.accountId);
            expect(mockAccountRepository.updateByInstance).toHaveBeenCalledWith(initAccountMocked, { 
                isBlocked: optionalInfoCases.blockStatus,  
            });

            expect(result).toEqual({ 
                context: `Account 1 has been ${dto.blockStatus ? 'blocked' : 'unblocked'} by user with id 2${dto.reason ? `. Reason: ${dto.reason}` : ''}`
            });
        })

        
        it.each(optionalInfoCases)('should return not found exception: Account undefined', async (optionalInfoCases) => {
            const dto = TestUtils.accountTests.DTOFactory(dtoGenerate(optionalInfoCases));

            mockAccountRepository.getByPk.mockResolvedValueOnce(null);
            
            await expect(service.setBlockStatus(dto)).rejects.toThrow(
                new HttpException('Account undefined', HttpStatus.NOT_FOUND)
            );
            
            expect(mockAccountRepository.getByPk).toHaveBeenCalledWith(dto.accountId);
            expect(mockAccountRepository.updateByInstance).not.toHaveBeenCalled();
        })
    })

    describe('changeEmail', () => {
        const dto: AccountTypes.AccountChangeEmailServiceParamsDto = TestUtils.accountTests.DTOFactory({
            accountId: 1,
            newEmail: 'newexample@gmail.com'
        }) 

        const uuid = TestUtils.accountTests.UUIDFactory([
            '1-uuid-uuid-uuid-uuid', 
            '2-uuid-uuid-uuid-uuid', 
            '3-uuid-uuid-uuid-uuid'
        ])
        const minutesTTL = 30;
        const token = 'TestToken'

        const readyId = `${RedisKeyType.EMAIL_CHANGING}:${dto.accountId}:${uuid[uuid.length-1]}`

        const commonLoadData = {
            id: readyId,
            accountData: {
                id: dto.accountId,
                newEmail: dto.newEmail,
            },
        };

        const mailTitle = 'Email change'

        it('should return basic return and send mail', async () => {
            const initAccount = TestUtils.accountTests.dataFactory({ id: dto.accountId });
            const initAccountMocked = initAccount.toMock();

            mockAccountRepository.getByEmail.mockResolvedValueOnce(null);
            mockAccountRepository.getByPk.mockResolvedValueOnce(initAccountMocked);

            jest.spyOn(cryptoWrapper, 'getUUID')
                .mockReturnValueOnce(uuid[0]!)
                .mockReturnValueOnce(uuid[1]!)
                .mockReturnValueOnce(uuid[2]!);

            jest.spyOn(cryptoWrapper, 'getToken').mockReturnValueOnce(token);

            mockRedisClient.get
                .mockResolvedValueOnce('occupied')
                .mockResolvedValueOnce('occupied')
                .mockResolvedValueOnce(null);
            
            const result = await service.changeEmail(dto);

            expect(mockRedisClient.get).toHaveBeenCalledTimes(uuid.length);
            expect(mockRedisClient.get).toHaveBeenLastCalledWith(readyId);

            const loadData: DTO.EmailChangingRedisDto = {
                id: commonLoadData.id,
                token: cryptoWrapper.getHashedToken(token),
                accountData: commonLoadData.accountData
            }
            const jsonLoadData = JSON.stringify(loadData);

            expect(mockRedisClient.set as jest.Mock).toHaveBeenCalledWith(readyId, jsonLoadData, 'EX', minutesTTL * 60);

            expect(mockMailService.sendMail).toHaveBeenCalledWith(
                dto.newEmail,
                mailTitle,
                `Click this link to change the email: http://localhost:5173/email-change/${readyId}/${token}`
            )

            expect(result).toEqual({
                context: `Change email session has been created with id ${readyId}`
            })
        })
    })
});
