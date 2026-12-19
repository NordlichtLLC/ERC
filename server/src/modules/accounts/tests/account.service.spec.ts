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
import { TestData, TestUtils } from '../../../utils/testUtils.ts';
import { HttpException, HttpStatus } from '@nestjs/common';
import { Redis } from 'ioredis';

import { AccountsService } from '../services/account.service.ts';
import { CryptoWrapperService } from '../../../common/cryptoWrapper/cryptoWrapper.service.ts';

const mockAccountRepository = jest.mocked(mock<AccountsRepository>());
const mockMailService = jest.mocked(mock<MailService>());
const mockRedisClient = jest.mocked(mock<Redis>());
const mockCryptoWrapper = jest.mocked(mock<CryptoWrapperService>())

const mockRedisService = jest.mocked(mock<RedisService>({
    getClient: () => mockRedisClient,
}));

const CryptoWrapper = new CryptoWrapperService()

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
                {
                    provide: CryptoWrapperService,
                    useValue: mockCryptoWrapper
                }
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

            mockCryptoWrapper.getUUID
                .mockReturnValueOnce(uuid[0]!)
                .mockReturnValueOnce(uuid[1]!)
                .mockReturnValueOnce(uuid[2]!);

            mockCryptoWrapper.getToken.mockReturnValueOnce(token);

            mockRedisClient.get
                .mockResolvedValueOnce('occupied')
                .mockResolvedValueOnce('occupied')
                .mockResolvedValueOnce(null);
            
            const result = await service.changeEmail(dto);

            expect(mockRedisClient.get).toHaveBeenCalledTimes(uuid.length);
            expect(mockRedisClient.get).toHaveBeenLastCalledWith(readyId);

            const loadData: DTO.EmailChangingRedisDto = {
                id: commonLoadData.id,
                token: mockCryptoWrapper.getHashedToken(token),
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


        it('should return conflict exception: Email already using', async () => {
            const conflictAccount = TestUtils.accountTests.dataFactory({ email: dto.newEmail });
            const conflictAccountMocked = conflictAccount.toMock();

            mockAccountRepository.getByEmail.mockResolvedValueOnce(conflictAccountMocked);

            await expect(service.changeEmail(dto)).rejects.toThrow(new HttpException('Account with same email already exist', HttpStatus.CONFLICT));
            expect(mockAccountRepository.getByPk).not.toHaveBeenCalled();
            expect(mockRedisClient.get).not.toHaveBeenCalled();
            expect(mockRedisClient.set as jest.Mock).not.toHaveBeenCalled();
            expect(mockMailService.sendMail).not.toHaveBeenCalled();
        })


        it('should return not found exception: Account undefined', async () => {
            mockAccountRepository.getByEmail.mockResolvedValueOnce(null);
            mockAccountRepository.getByPk.mockResolvedValueOnce(null);

            await expect(service.changeEmail(dto)).rejects.toThrow(new HttpException('Account undefined', HttpStatus.NOT_FOUND));
            expect(mockAccountRepository.getByEmail).toHaveBeenCalledWith(dto.newEmail);
            expect(mockRedisClient.get).not.toHaveBeenCalled();
            expect(mockRedisClient.set as jest.Mock).not.toHaveBeenCalled();
            expect(mockMailService.sendMail).not.toHaveBeenCalled();
        })
    })

    describe('confirmEmailChanging', () => {
        type ForceInfoCase = {
			force: true
		} | {
            force?: false,
            emailChangeToken: string
        };

        const token = 'TestToken';
        const badToken = 'BadToken'

        const forceInfoCases: ForceInfoCase[] = [
            { force: true },
            { force: false, emailChangeToken: token }
        ];

        const commonInfo = {
            emailChangeId: 'email-changing:1:1'
        } as const;

        const dtoGenerate = (forceInfoCase: ForceInfoCase): AccountTypes.AccountConfirmEmailChangeServiceParamsDto => {
            return {
                ...commonInfo,
                ...forceInfoCase
            }
        };

        const badTokenDto: AccountTypes.AccountConfirmEmailChangeServiceParamsDto = {
            ...commonInfo,
            force: false,
            emailChangeToken: badToken
        }

        const hashedToken = CryptoWrapper.getHashedToken(token);

        const RedisData: DTO.EmailChangingRedisDto = {
            accountData: {
                id: 1,
                newEmail: 'newexample@gmail.com'
            },
            id: 'email-changing:1:1',
            token: hashedToken
        };

        const jsonRedisData = JSON.stringify(RedisData);

        const conflictKeys = ['email-changing:1:1', 'email-changing:1:2', 'email-changing:1:3'];

        it.each(forceInfoCases)('should return basic return', async (forceInfoCase) => {
            const dto = TestUtils.accountTests.DTOFactory(dtoGenerate(forceInfoCase));

            const initAccount = TestUtils.accountTests.dataFactory({ id: RedisData.accountData.id });
            const initAccountMocked = initAccount.toMock();

            mockRedisClient.get.mockResolvedValueOnce(jsonRedisData);
            mockAccountRepository.getByEmail.mockResolvedValueOnce(null);

            if(!dto.force)
                mockCryptoWrapper.compareToken.mockReturnValue(true);

            mockAccountRepository.getByPk.mockResolvedValueOnce(initAccountMocked);
            mockRedisService.findByKeys.mockResolvedValue(conflictKeys);
            
            const result = await service.confirmEmailChanging(dto);
            
            expect(mockRedisClient.get).toHaveBeenCalledWith(dto.emailChangeId);
            expect(mockAccountRepository.getByEmail).toHaveBeenCalledWith(RedisData.accountData.newEmail);
            
            if(!dto.force)
                expect(mockCryptoWrapper.compareToken).toHaveBeenCalledWith(RedisData.token, dto.emailChangeToken);

            expect(mockAccountRepository.getByPk).toHaveBeenCalledWith(RedisData.accountData.id);
            expect(mockRedisService.findByKeys).toHaveBeenCalledWith(RedisKeyType.EMAIL_CHANGING, RedisData.accountData.id);

            expect(mockRedisClient.del).toHaveBeenCalledTimes(conflictKeys.length);

            expect(mockRedisClient.del.mock.calls).toEqual(
                conflictKeys.map(key => [key]),
            );
            
            expect(mockAccountRepository.updateByInstance).toHaveBeenCalledWith(initAccountMocked, {
                email: RedisData.accountData.newEmail
            });
            
            expect(result).toEqual({ context: 'Account with ID 1 has changed its email' })
        });


        it.each(forceInfoCases)('should return bad request exception: Email changing undefined', async (forceInfoCases) => {
            const dto = TestUtils.accountTests.DTOFactory(dtoGenerate(forceInfoCases));

            mockRedisClient.get.mockResolvedValueOnce(null);

            await expect(service.confirmEmailChanging(dto)).rejects.toThrow(new HttpException('Email change undefined or expired', HttpStatus.BAD_REQUEST));

            expect(mockRedisClient.get).toHaveBeenCalledWith(dto.emailChangeId);

            expect(mockAccountRepository.getByEmail).not.toHaveBeenCalled();
            expect(mockCryptoWrapper.compareToken).not.toHaveBeenCalled();
            expect(mockAccountRepository.getByPk).not.toHaveBeenCalled();
            expect(mockRedisService.findByKeys).not.toHaveBeenCalled();
            expect(mockRedisClient.del).not.toHaveBeenCalled();
            expect(mockAccountRepository.updateByInstance).not.toHaveBeenCalled();
        });


        it.each(forceInfoCases)('should return bad request exception: Email changing undefined', async (forceInfoCases) => {
            const dto = TestUtils.accountTests.DTOFactory(dtoGenerate(forceInfoCases));

            const conflictAccount = TestUtils.accountTests.dataFactory({ email: RedisData.accountData.newEmail });
            const conflictAccountMocked = conflictAccount.toMock(); 

            mockRedisClient.get.mockResolvedValueOnce(jsonRedisData);
            mockAccountRepository.getByEmail.mockResolvedValueOnce(conflictAccountMocked);

            await expect(service.confirmEmailChanging(dto)).rejects.toThrow(new HttpException('Account with same email already exist', HttpStatus.CONFLICT));

            expect(mockRedisClient.get).toHaveBeenCalledWith(dto.emailChangeId);
            expect(mockAccountRepository.getByEmail).toHaveBeenCalledWith(RedisData.accountData.newEmail);

            expect(mockCryptoWrapper.compareToken).not.toHaveBeenCalled();
            expect(mockAccountRepository.getByPk).not.toHaveBeenCalled();
            expect(mockRedisService.findByKeys).not.toHaveBeenCalled();
            expect(mockRedisClient.del).not.toHaveBeenCalled();
            expect(mockAccountRepository.updateByInstance).not.toHaveBeenCalled();
        });


        it('should return unauthorized exception: Invalid token', async () => {
            const dto = TestUtils.accountTests.DTOFactory(badTokenDto);

            mockRedisClient.get.mockResolvedValueOnce(jsonRedisData);
            mockAccountRepository.getByEmail.mockResolvedValueOnce(null);
            mockCryptoWrapper.compareToken.mockReturnValueOnce(false);

            await expect(service.confirmEmailChanging(dto)).rejects.toThrow(new HttpException('Invalid token', HttpStatus.UNAUTHORIZED));

            expect(mockRedisClient.get).toHaveBeenCalledWith(dto.emailChangeId);
            expect(mockAccountRepository.getByEmail).toHaveBeenCalledWith(RedisData.accountData.newEmail);
            expect(mockCryptoWrapper.compareToken).toHaveBeenCalledWith(RedisData.token, dto.emailChangeToken);

            expect(mockAccountRepository.getByPk).not.toHaveBeenCalled();
            expect(mockRedisService.findByKeys).not.toHaveBeenCalled();
            expect(mockRedisClient.del).not.toHaveBeenCalled();
            expect(mockAccountRepository.updateByInstance).not.toHaveBeenCalled();
        });


        it.each(forceInfoCases)('should return not found exception: Account undefined', async (forceInfoCases) => {
            const dto = TestUtils.accountTests.DTOFactory(dtoGenerate(forceInfoCases));

            mockRedisClient.get.mockResolvedValueOnce(jsonRedisData);
            mockAccountRepository.getByEmail.mockResolvedValueOnce(null);

            if(!dto.force)
                mockCryptoWrapper.compareToken.mockReturnValue(true);

            mockAccountRepository.getByPk.mockResolvedValueOnce(null);

            await expect(service.confirmEmailChanging(dto)).rejects.toThrow(new HttpException('Account undefined', HttpStatus.NOT_FOUND));

            expect(mockRedisClient.get).toHaveBeenCalledWith(dto.emailChangeId);

            expect(mockRedisClient.get).toHaveBeenCalledWith(dto.emailChangeId);
            expect(mockAccountRepository.getByEmail).toHaveBeenCalledWith(RedisData.accountData.newEmail);
            
            if(!dto.force)
                expect(mockCryptoWrapper.compareToken).toHaveBeenCalledWith(RedisData.token, dto.emailChangeToken);

            expect(mockAccountRepository.getByPk).toHaveBeenCalledWith(RedisData.accountData.id);

            expect(mockRedisService.findByKeys).not.toHaveBeenCalled();
            expect(mockRedisClient.del).not.toHaveBeenCalled();
            expect(mockAccountRepository.updateByInstance).not.toHaveBeenCalled();
        });
    })

    describe('newChangePassword', () => {
        const dto: AccountTypes.AccountNewChangePasswordServiceParamsDto = TestUtils.accountTests.DTOFactory({
            accountId: 1
        });

        const uuid = TestUtils.accountTests.UUIDFactory([
            '1-uuid-uuid-uuid-uuid', 
            '2-uuid-uuid-uuid-uuid', 
            '3-uuid-uuid-uuid-uuid'
        ])
        const minutesTTL = 30;
        const token = 'TestToken'
        const hashedToken = CryptoWrapper.getHashedToken(token)

        const readyId = `${RedisKeyType.PASSWORD_CHANGING}:${dto.accountId}:${uuid[uuid.length-1]}`

        const commonLoadData = {
            id: readyId,
            accountId: dto.accountId,
        };

        const mailTitle = 'Password change'
        
        it('should return basic return and send email', async () => {
            const initAccount = TestUtils.accountTests.dataFactory({ id: dto.accountId });
            const initAccountMocked = initAccount.toMock();

            mockAccountRepository.getByPk.mockResolvedValueOnce(initAccountMocked);

            mockCryptoWrapper.getUUID
                .mockReturnValueOnce(uuid[0]!)
                .mockReturnValueOnce(uuid[1]!)
                .mockReturnValueOnce(uuid[2]!);

            mockCryptoWrapper.getToken.mockReturnValueOnce(token);
            mockCryptoWrapper.getHashedToken.mockReturnValueOnce(hashedToken)

            mockRedisClient.get
                .mockResolvedValueOnce('occupied')
                .mockResolvedValueOnce('occupied')
                .mockResolvedValueOnce(null);

            const result = await service.newChangePassword(dto);

            expect(mockAccountRepository.getByPk).toHaveBeenCalledWith(dto.accountId);
            expect(mockRedisClient.get).toHaveBeenCalledTimes(uuid.length);
            expect(mockRedisClient.get).toHaveBeenLastCalledWith(readyId);

            const loadData: DTO.PasswordChangingRedisDto = {
                id: commonLoadData.id,
                token: CryptoWrapper.getHashedToken(token),
                accountId: commonLoadData.accountId
            }
            const jsonLoadData = JSON.stringify(loadData);

            expect(mockRedisClient.set as jest.Mock).toHaveBeenCalledWith(readyId, jsonLoadData, 'EX', minutesTTL * 60);

            expect(mockMailService.sendMail).toHaveBeenCalledWith(
                initAccountMocked.email,
                mailTitle,
                `Click this link to change the password: http://localhost:5173/password-change/${readyId}/${token}`
            )

            expect(result).toEqual({
                context: `New password change has been created with id ${readyId}`
            })
        })


        it('should return not found exception: Account undefined', async () => {
            mockAccountRepository.getByPk.mockResolvedValueOnce(null);

            await expect(service.newChangePassword(dto)).rejects.toThrow(new HttpException('Account undefined', HttpStatus.NOT_FOUND));
            expect(mockRedisClient.get).not.toHaveBeenCalled();
            expect(mockRedisClient.set as jest.Mock).not.toHaveBeenCalled();
            expect(mockMailService.sendMail).not.toHaveBeenCalled();
        })
    })

    describe('setPassword', () => {
        type ForceInfoCase = {
			force: true,
            accountId: number
		} | {
            force?: false,
            changingPasswordId: string,
            changingPasswordToken: string
        };

        const commonInfo = {
            newPassword: 'New Password',
        } as const;

        const token = 'TestToken';
        const badToken = 'BadToken';

        const conflictKeys = ['password-changing:1:1', 'password-changing:1:2', 'password-changing:1:3'];

        const hashedNewPassword = 'Hashed Password';
        const saltRounds = 12;

        const unforcedDto = {
            changingPasswordId: 'password-changing:1:1',
            changingPasswordToken: token,
            false: false
        } as const;

        const badTokenDto: AccountTypes.AccountSetPasswordServiceParamsDto = {
            ...commonInfo,
            force: false,
            changingPasswordToken: badToken,
            changingPasswordId: 'password-changing:1:1'
        }

        const forceInfoCases: ForceInfoCase[] = [
            { force: true, accountId: 1 },
            { ...unforcedDto }
        ];

        const dtoGenerate = (forceInfoCase: ForceInfoCase): AccountTypes.AccountSetPasswordServiceParamsDto => {
            return {
                ...commonInfo,
                ...forceInfoCase
            }
        };

        const hashedToken = CryptoWrapper.getHashedToken(token);

        const RedisData: DTO.PasswordChangingRedisDto = {
            accountId: 1,
            id: 'password-changing:1:1',
            token: hashedToken
        };

        const jsonRedisData = JSON.stringify(RedisData);


        it.each(forceInfoCases)('should return basic return', async (forceInfoCase) => {
            const dto = TestUtils.accountTests.DTOFactory(dtoGenerate(forceInfoCase));
            let initAccount: TestData

            if(dto.force) {
                initAccount = TestUtils.accountTests.dataFactory({ id: dto.accountId });
                mockAccountRepository.getByPk.mockResolvedValueOnce(initAccount.toMock());
            } else {
                initAccount = TestUtils.accountTests.dataFactory({ id: RedisData.accountId });

                mockRedisClient.get.mockResolvedValueOnce(jsonRedisData);
                mockAccountRepository.getByPk.mockResolvedValueOnce(initAccount.toMock());
                mockCryptoWrapper.compareToken.mockReturnValueOnce(true);
                mockRedisService.findByKeys.mockResolvedValue(conflictKeys);
            }

            mockCryptoWrapper.getBcryptHash.mockResolvedValue(hashedNewPassword);


            const result = await service.setPassword(dto);
            
            if(dto.force) 
                expect(mockAccountRepository.getByPk).toHaveBeenCalledWith(dto.accountId);
            else {
                expect(mockRedisClient.get).toHaveBeenCalledWith(dto.changingPasswordId);
                expect(mockAccountRepository.getByPk).toHaveBeenCalledWith(RedisData.accountId);
                expect(mockCryptoWrapper.compareToken).toHaveBeenCalledWith(RedisData.token, dto.changingPasswordToken);
                expect(mockRedisService.findByKeys).toHaveBeenCalledWith(RedisKeyType.PASSWORD_CHANGING, RedisData.accountId);
                expect(mockRedisClient.del).toHaveBeenCalledTimes(conflictKeys.length);

                expect(mockRedisClient.del.mock.calls).toEqual(
                    conflictKeys.map(key => [key]),
                );
            }

            expect(mockCryptoWrapper.getBcryptHash).toHaveBeenCalledWith(dto.newPassword, saltRounds);
            expect(mockAccountRepository.updateByInstance).toHaveBeenCalledWith(initAccount.toMock(), { password: hashedNewPassword });
            
            expect(result).toEqual({ context: 'Account with id 1 has changed its password' })
        });


        it.each(forceInfoCases)('should return not found exception: Account undefined', async (forceInfoCases) => {
            const dto = TestUtils.accountTests.DTOFactory(dtoGenerate(forceInfoCases));

            if(dto.force)
                mockAccountRepository.getByPk.mockResolvedValueOnce(null);
            else {
                mockRedisClient.get.mockResolvedValueOnce(jsonRedisData);
                mockAccountRepository.getByPk.mockResolvedValueOnce(null);
            }

            await expect(service.setPassword(dto)).rejects.toThrow(new HttpException('Account undefined', HttpStatus.NOT_FOUND));

            if(dto.force)
                expect(mockAccountRepository.getByPk).toHaveBeenCalledWith(dto.accountId);
            else {
                expect(mockRedisClient.get).toHaveBeenCalledWith(dto.changingPasswordId);
                expect(mockAccountRepository.getByPk).toHaveBeenCalledWith(RedisData.accountId);
            }

            expect(mockCryptoWrapper.compareToken).not.toHaveBeenCalled();
            expect(mockRedisService.findByKeys).not.toHaveBeenCalled();
            expect(mockRedisClient.del).not.toHaveBeenCalled();
            expect(mockCryptoWrapper.getBcryptHash).not.toHaveBeenCalled();
            expect(mockAccountRepository.updateByInstance).not.toHaveBeenCalled();
        })


        it('should return not found exception: Changing password session undefined', async () => {
            const dto = TestUtils.accountTests.DTOFactory({ ...commonInfo, ...unforcedDto });

            mockRedisClient.get.mockResolvedValueOnce(null);

            await expect(service.setPassword(dto)).rejects.toThrow(new HttpException('Changing password session undefined', HttpStatus.NOT_FOUND));

            expect(mockRedisClient.get).toHaveBeenCalledWith(dto.changingPasswordId);

            expect(mockAccountRepository.getByPk).not.toHaveBeenCalled();
            expect(mockCryptoWrapper.compareToken).not.toHaveBeenCalled();
            expect(mockRedisService.findByKeys).not.toHaveBeenCalled();
            expect(mockRedisClient.del).not.toHaveBeenCalled();
            expect(mockCryptoWrapper.getBcryptHash).not.toHaveBeenCalled();
            expect(mockAccountRepository.updateByInstance).not.toHaveBeenCalled();
        })


        it('should return unauthorized exception: Invalid token', async () => {
            const dto = TestUtils.accountTests.DTOFactory(badTokenDto);
            const initAccount = TestUtils.accountTests.dataFactory({ id: RedisData.accountId });

            mockRedisClient.get.mockResolvedValueOnce(jsonRedisData);
            mockAccountRepository.getByPk.mockResolvedValueOnce(initAccount.toMock());
            mockCryptoWrapper.compareToken.mockReturnValueOnce(false);

            await expect(service.setPassword(dto)).rejects.toThrow(new HttpException('Invalid token', HttpStatus.UNAUTHORIZED));

            expect(mockRedisClient.get).toHaveBeenCalledWith(dto.changingPasswordId);
            expect(mockAccountRepository.getByPk).toHaveBeenCalledWith(RedisData.accountId);
            expect(mockCryptoWrapper.compareToken).toHaveBeenCalledWith(RedisData.token, dto.changingPasswordToken);

            expect(mockRedisService.findByKeys).not.toHaveBeenCalled();
            expect(mockRedisClient.del).not.toHaveBeenCalled();
            expect(mockCryptoWrapper.getBcryptHash).not.toHaveBeenCalled();
            expect(mockAccountRepository.updateByInstance).not.toHaveBeenCalled();
        })
    })

    describe('registerEmailConfirm', () => {
        const dto: AccountTypes.AccountNewConfirmServiceParamsDto = TestUtils.accountTests.DTOFactory({
            accountData: {
                birthDate: '2008-04-02',
                email: 'test@example.com',
                name: 'Test User',
                password: 'password123',
                type: AccountTypes.AccountType.CUSTOMER,
            }
        });

        const hashedPassword = 'hashedPassword';

        const uuid = TestUtils.accountTests.UUIDFactory([
            '1-uuid-uuid-uuid-uuid', 
            '2-uuid-uuid-uuid-uuid', 
            '3-uuid-uuid-uuid-uuid'
        ])
        const minutesTTL = 30;
        const saltRounds = 12;
        const token = 'TestToken'
        const hashedToken = CryptoWrapper.getHashedToken(token)

        const readyId = `${RedisKeyType.EMAIL_CONFIRM}:${dto.accountData.email}:${uuid[uuid.length-1]}`

        const mailTitle = 'Email confirm'

        it('should return basic return', async () => {
            mockAccountRepository.getByEmail.mockResolvedValueOnce(null);
            mockCryptoWrapper.getBcryptHash.mockResolvedValueOnce(hashedPassword);
            
            mockCryptoWrapper.getUUID
                .mockReturnValueOnce(uuid[0]!)
                .mockReturnValueOnce(uuid[1]!)
                .mockReturnValueOnce(uuid[2]!);

            mockRedisClient.get
                .mockResolvedValueOnce('occupied')
                .mockResolvedValueOnce('occupied')
                .mockResolvedValueOnce(null);

            mockCryptoWrapper.getToken.mockReturnValueOnce(token);
            mockCryptoWrapper.getHashedToken.mockReturnValueOnce(hashedToken);

            const loadData: DTO.EmailConfirmationRedisDto = {
                id: readyId,
                token: hashedToken,
                accountData: {
                    ...dto.accountData,
                    password: hashedPassword,
                },
            };
            const jsonLoadData = JSON.stringify(loadData);

            const result = await service.registerEmailConfirm(dto);

            expect(mockAccountRepository.getByEmail).toHaveBeenCalledWith(dto.accountData.email);
            expect(mockCryptoWrapper.getBcryptHash).toHaveBeenCalledWith(dto.accountData.password, saltRounds);

            expect(mockRedisClient.get).toHaveBeenCalledTimes(uuid.length);
            expect(mockRedisClient.get).toHaveBeenLastCalledWith(readyId);

            expect(mockCryptoWrapper.getToken).toHaveBeenCalled();
            expect(mockCryptoWrapper.getHashedToken).toHaveBeenCalledWith(token);

            expect(mockRedisClient.set as jest.Mock).toHaveBeenCalledWith(readyId, jsonLoadData, 'EX', minutesTTL * 60);

            expect(mockMailService.sendMail).toHaveBeenCalledWith(
                dto.accountData.email,
                mailTitle,
                `Click this link to confirm the email: http://localhost:5173/email-confirm/${readyId}/${token}`
            )

            expect(result).toEqual({
                context: `New email confirm has been created with id ${readyId}`
            })
        })


        it('should return conflict exception: Account with same email already exist', async () => {
            const conflictAccount = TestUtils.accountTests.dataFactory({ email: dto.accountData.email });
            const conflictAccountMocked = conflictAccount.toMock();

            mockAccountRepository.getByEmail.mockResolvedValueOnce(conflictAccountMocked);

            await expect(service.registerEmailConfirm(dto)).rejects.toThrow(new HttpException('Account with same email already exist', HttpStatus.CONFLICT));

            expect(mockCryptoWrapper.getBcryptHash).not.toHaveBeenCalled();
            expect(mockRedisClient.get).not.toHaveBeenCalled();
            expect(mockCryptoWrapper.getToken).not.toHaveBeenCalled();
            expect(mockCryptoWrapper.getHashedToken).not.toHaveBeenCalled();
            expect(mockRedisClient.set as jest.Mock).not.toHaveBeenCalled();
            expect(mockMailService.sendMail).not.toHaveBeenCalled();
        })
    });

    describe('register', () => {
        type ForceInfoCase = {
            force: boolean
        };

        const token = 'TestToken';
        const badToken = 'BadToken';

        const conflictKeys = ['email-confirmation:1:1', 'email-confirmation:1:2', 'email-confirmation:1:3'];

        const hashedNewPassword = 'Hashed Password';

        const commonInfo = {
            emailConfirmId: 'email-confirmation:1:1',
            emailConfirmToken: token,
        }

        const badCommonInfo = {
            emailConfirmId: 'email-confirmation:1:1',
            emailConfirmToken: badToken,
            force: false
        }

        const forceInfoCases: ForceInfoCase[] = [
            { force: true },
            { force: false }
        ];

        const dtoGenerate = (forceInfoCase: ForceInfoCase): AccountTypes.AccountRegisterServiceParamsDto => {
            return {
                ...commonInfo,
                ...forceInfoCase
            }
        };

        const hashedToken = CryptoWrapper.getHashedToken(token);

        const RedisData: DTO.EmailConfirmationRedisDto = {
            accountData: {
                birthDate: '2008-04-02',
                email: 'test@example.com',
                name: 'Test User',
                password: hashedNewPassword,
                type: AccountTypes.AccountType.CUSTOMER,
            },
            id: 'email-confirmation:1:1',
            token: hashedToken
        };

        const jsonRedisData = JSON.stringify(RedisData);

        it.each(forceInfoCases)('should return basic return', async (forceInfoCase) => {
            const dto = TestUtils.accountTests.DTOFactory(dtoGenerate(forceInfoCase));

            const newAccount = TestUtils.accountTests.dataFactory({ ...RedisData.accountData });
            const newAccountMocked = newAccount.toMock();

            mockRedisClient.get.mockResolvedValueOnce(jsonRedisData);
            
            if(dto.force)
                mockCryptoWrapper.compareToken.mockReturnValueOnce(true);

            mockAccountRepository.getByEmail.mockResolvedValueOnce(null);
            mockRedisService.findByKeys.mockResolvedValue(conflictKeys);
            mockAccountRepository.create.mockResolvedValueOnce(newAccountMocked);

            const result = await service.register(dto);

            expect(mockRedisClient.get).toHaveBeenCalledWith(dto.emailConfirmId);
            
            if(!dto.force)
                expect(mockCryptoWrapper.compareToken).toHaveBeenCalledWith(RedisData.token, dto.emailConfirmToken);

            expect(mockAccountRepository.getByEmail).toHaveBeenCalledWith(RedisData.accountData.email);
            expect(mockRedisService.findByKeys).toHaveBeenCalledWith(RedisKeyType.EMAIL_CONFIRM, RedisData.accountData.email);
            expect(mockRedisClient.del).toHaveBeenCalledTimes(conflictKeys.length);

            expect(mockRedisClient.del.mock.calls).toEqual(
                conflictKeys.map(key => [key]),
            );

            expect(mockAccountRepository.create).toHaveBeenCalledWith(RedisData.accountData);

            expect(result).toEqual({ 
                context: `New account has been registered with ID ${newAccountMocked.id}`,
			    container: newAccountMocked,
            });
        });


        it.each(forceInfoCases)('should return bad request exception: Email confirmation undefined or expired', async (forceInfoCase) => {
            const dto = TestUtils.accountTests.DTOFactory(dtoGenerate(forceInfoCase));

            mockRedisClient.get.mockResolvedValueOnce(null);

            await expect(service.register(dto)).rejects.toThrow(new HttpException('Email confirmation undefined or expired', HttpStatus.BAD_REQUEST));

            expect(mockRedisClient.get).toHaveBeenCalledWith(dto.emailConfirmId);

            expect(mockCryptoWrapper.compareToken).not.toHaveBeenCalled();
            expect(mockAccountRepository.getByEmail).not.toHaveBeenCalled();
            expect(mockRedisService.findByKeys).not.toHaveBeenCalled();
            expect(mockRedisClient.del).not.toHaveBeenCalled();
            expect(mockAccountRepository.create).not.toHaveBeenCalled();
        });


        it('should return unauthorized exception: Invalid token', async () => {
            const dto = TestUtils.accountTests.DTOFactory(badCommonInfo);

            mockRedisClient.get.mockResolvedValueOnce(jsonRedisData);
            mockCryptoWrapper.compareToken.mockReturnValueOnce(false);
            
            await expect(service.register(dto)).rejects.toThrow(new HttpException('Invalid token', HttpStatus.UNAUTHORIZED));

            expect(mockRedisClient.get).toHaveBeenCalledWith(dto.emailConfirmId);
            expect(mockCryptoWrapper.compareToken).toHaveBeenCalledWith(RedisData.token, dto.emailConfirmToken);

            expect(mockAccountRepository.getByEmail).not.toHaveBeenCalled();
            expect(mockRedisService.findByKeys).not.toHaveBeenCalled();
            expect(mockRedisClient.del).not.toHaveBeenCalled();
            expect(mockAccountRepository.create).not.toHaveBeenCalled();
        })


        it.each(forceInfoCases)('should return conflict exception: Account with same email already exist', async (forceInfoCase) => {
            const dto = TestUtils.accountTests.DTOFactory(dtoGenerate(forceInfoCase));

            const conflictAccount = TestUtils.accountTests.dataFactory({ email: RedisData.accountData.email });
            const conflictAccountMocked = conflictAccount.toMock();

            mockRedisClient.get.mockResolvedValueOnce(jsonRedisData);

            if(!dto.force)
                mockCryptoWrapper.compareToken.mockReturnValueOnce(true);

            mockAccountRepository.getByEmail.mockResolvedValueOnce(conflictAccountMocked);

            await expect(service.register(dto)).rejects.toThrow(new HttpException('Account with same email already exist', HttpStatus.CONFLICT));

            expect(mockRedisClient.get).toHaveBeenCalledWith(dto.emailConfirmId);

            if(!dto.force)
                expect(mockCryptoWrapper.compareToken).toHaveBeenCalledWith(RedisData.token, dto.emailConfirmToken);

            expect(mockAccountRepository.getByEmail).toHaveBeenCalledWith(RedisData.accountData.email);

            expect(mockRedisService.findByKeys).not.toHaveBeenCalled();
            expect(mockRedisClient.del).not.toHaveBeenCalled();
            expect(mockAccountRepository.create).not.toHaveBeenCalled();
        });
    });
});
