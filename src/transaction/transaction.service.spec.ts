import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import { TransactionService } from './transaction.service';
import { User, UserDocument } from '../schemas/user.schema';
import {
  Transaction,
  TransactionDocument,
  TransactionType,
} from '../schemas/transaction.schema';
import { MembershipTier } from '../schemas/membership.schema';
import { CreateTransactionDto } from '../dto/transaction.dto';
import { NotFoundException } from '@nestjs/common';
import { MembershipService } from '../membership/membership.service';

describe('TransactionService', () => {
  let service: TransactionService;
  let userModel: any;
  let transactionModel: any;
  let membershipService: any;

  const mockUser: Partial<UserDocument> = {
    _id: 'user123',
    email: 'test@example.com',
    firstName: 'Test',
    lastName: 'User',
    membershipTier: MembershipTier.SILVER,
    totalPurchases: 1000,
    totalSavings: 15,
    isActive: true,
    save: jest.fn(),
  };

  const mockTransaction: Partial<TransactionDocument> = {
    _id: 'transaction123',
    user: 'user123' as any,
    type: TransactionType.PURCHASE,
    amount: 100,
    rebateAmount: 1.5,
    rebatePercentage: 1.5,
    finalAmount: 98.5,
    userMembershipTier: MembershipTier.SILVER,
    productName: 'Test Product',
    category: 'Electronics',
    description: 'Test transaction',
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TransactionService,
        {
          provide: getModelToken(User.name),
          useValue: {
            findById: jest.fn(),
            findByIdAndUpdate: jest.fn(),
          },
        },
        {
          provide: getModelToken(Transaction.name),
          useValue: {
            create: jest.fn(),
            find: jest.fn().mockReturnValue({
              sort: jest.fn().mockReturnValue({
                limit: jest.fn().mockReturnValue({
                  skip: jest.fn(),
                }),
              }),
            }),
            findOne: jest.fn().mockReturnValue({
              populate: jest.fn().mockReturnValue({
                exec: jest.fn(),
              }),
            }),
            countDocuments: jest.fn(),
            aggregate: jest.fn(),
          },
        },
        {
          provide: MembershipService,
          useValue: {
            calculateRebate: jest.fn(),
          },
        },
      ],
    }).compile();

    service = module.get<TransactionService>(TransactionService);
    userModel = module.get(getModelToken(User.name));
    transactionModel = module.get(getModelToken(Transaction.name));
    membershipService = module.get(MembershipService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('createTransaction', () => {
    it('should create a purchase transaction with rebate', async () => {
      const createTransactionDto: CreateTransactionDto = {
        type: TransactionType.PURCHASE,
        amount: 100,
        productName: 'Test Product',
        category: 'Electronics',
        description: 'Test transaction',
      };

      userModel.findById.mockResolvedValue(mockUser);
      membershipService.calculateRebate.mockResolvedValue({
        rebateAmount: 1.5,
        rebatePercentage: 1.5,
        finalAmount: 98.5,
      });
      transactionModel.create.mockResolvedValue(mockTransaction);

      const result = await service.createTransaction(
        'user123',
        createTransactionDto,
      );

      expect(result).toHaveProperty('id');
      expect(result).toHaveProperty('amount', 100);
      expect(result).toHaveProperty('rebateAmount', 1.5);
      expect(result).toHaveProperty('finalAmount', 98.5);
    });

    it('should create a membership fee transaction without rebate', async () => {
      const membershipFeeDto: CreateTransactionDto = {
        type: TransactionType.MEMBERSHIP_FEE,
        amount: 50,
        productName: 'Membership Fee',
        description: 'Monthly membership fee',
      };

      userModel.findById.mockResolvedValue(mockUser);
      membershipService.calculateRebate.mockResolvedValue({
        rebateAmount: 0,
        rebatePercentage: 0,
        finalAmount: 50,
      });
      transactionModel.create.mockResolvedValue({
        ...mockTransaction,
        type: TransactionType.MEMBERSHIP_FEE,
        rebateAmount: 0,
        finalAmount: 50,
      });

      const result = await service.createTransaction(
        'user123',
        membershipFeeDto,
      );

      expect(result).toHaveProperty('type', TransactionType.MEMBERSHIP_FEE);
      expect(result).toHaveProperty('rebateAmount', 0);
      expect(result).toHaveProperty('finalAmount', 50);
    });

    it('should throw NotFoundException if user not found', async () => {
      const createTransactionDto: CreateTransactionDto = {
        type: TransactionType.PURCHASE,
        amount: 100,
        productName: 'Test Product',
      };

      userModel.findById.mockResolvedValue(null);

      await expect(
        service.createTransaction('nonexistent', createTransactionDto),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('getUserTransactions', () => {
    it('should return user transactions with pagination', async () => {
      const mockTransactions = [mockTransaction];
      userModel.findById.mockResolvedValue(mockUser);
      transactionModel.find.mockReturnValue({
        sort: jest.fn().mockReturnValue({
          limit: jest.fn().mockReturnValue({
            skip: jest.fn().mockReturnValue({
              exec: jest.fn().mockResolvedValue(mockTransactions),
            }),
          }),
        }),
      });
      transactionModel.countDocuments.mockResolvedValue(1);
      transactionModel.aggregate.mockResolvedValue([{ totalSavings: 15 }]);

      const result = await service.getUserTransactions('user123', 10, 0);

      expect(result).toHaveProperty('transactions');
      expect(result).toHaveProperty('total', 1);
      expect(result).toHaveProperty('totalSavings', 15);
      expect(Array.isArray(result.transactions)).toBe(true);
    });

    it('should return empty transactions for user with no transactions', async () => {
      userModel.findById.mockResolvedValue(mockUser);
      transactionModel.find.mockReturnValue({
        sort: jest.fn().mockReturnValue({
          limit: jest.fn().mockReturnValue({
            skip: jest.fn().mockReturnValue({
              exec: jest.fn().mockResolvedValue([]),
            }),
          }),
        }),
      });
      transactionModel.countDocuments.mockResolvedValue(0);
      transactionModel.aggregate.mockResolvedValue([]);

      const result = await service.getUserTransactions('user123', 10, 0);

      expect(result.transactions).toHaveLength(0);
      expect(result.total).toBe(0);
    });
  });

  describe('getTransactionStats', () => {
    it('should return transaction statistics', async () => {
      userModel.findById.mockResolvedValue(mockUser);
      transactionModel.aggregate.mockResolvedValue([
        {
          totalTransactions: 5,
          totalSpent: 1000,
          totalSaved: 15,
          averageTransactionAmount: 200,
        },
      ]);

      const result = await service.getTransactionStats('user123');

      expect(result).toHaveProperty('totalTransactions');
      expect(result).toHaveProperty('totalSpent', 1000);
      expect(result).toHaveProperty('totalSaved', 15);
      expect(result).toHaveProperty('averageTransactionAmount');
      expect(result).toHaveProperty('membershipTier', 'silver');
    });

    it('should return zero stats for user with no transactions', async () => {
      const userWithNoTransactions = {
        ...mockUser,
        totalPurchases: 0,
        totalSavings: 0,
      };
      userModel.findById.mockResolvedValue(userWithNoTransactions);
      transactionModel.aggregate.mockResolvedValue([]);

      const result = await service.getTransactionStats('user123');

      expect(result.totalSpent).toBe(0);
      expect(result.totalSaved).toBe(0);
    });
  });

  describe('simulatePurchase', () => {
    it('should simulate a purchase transaction', async () => {
      userModel.findById.mockResolvedValue(mockUser);
      membershipService.calculateRebate.mockResolvedValue({
        rebateAmount: 1.5,
        rebatePercentage: 1.5,
        finalAmount: 98.5,
      });

      const result = await service.simulatePurchase('user123', 100);

      expect(result).toHaveProperty('originalAmount', 100);
      expect(result).toHaveProperty('membershipTier', 'silver');
      expect(result).toHaveProperty('rebatePercentage', 1.5);
      expect(result).toHaveProperty('rebateAmount', 1.5);
      expect(result).toHaveProperty('finalAmount', 98.5);
      expect(result).toHaveProperty('savings');
    });

    it('should handle Bronze tier (0% rebate)', async () => {
      const bronzeUser = { ...mockUser, membershipTier: MembershipTier.BRONZE };
      userModel.findById.mockResolvedValue(bronzeUser);
      membershipService.calculateRebate.mockResolvedValue({
        rebateAmount: 0,
        rebatePercentage: 0,
        finalAmount: 100,
      });

      const result = await service.simulatePurchase('user123', 100);

      expect(result.rebateAmount).toBe(0);
      expect(result.finalAmount).toBe(100);
    });

    it('should handle Gold tier (2% rebate)', async () => {
      const goldUser = { ...mockUser, membershipTier: MembershipTier.GOLD };
      userModel.findById.mockResolvedValue(goldUser);
      membershipService.calculateRebate.mockResolvedValue({
        rebateAmount: 2,
        rebatePercentage: 2,
        finalAmount: 98,
      });

      const result = await service.simulatePurchase('user123', 100);

      expect(result.rebateAmount).toBe(2);
      expect(result.finalAmount).toBe(98);
    });

    it('should throw NotFoundException if user not found', async () => {
      userModel.findById.mockResolvedValue(null);

      await expect(
        service.simulatePurchase('nonexistent', 100),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('getTransactionById', () => {
    it('should return transaction by ID', async () => {
      transactionModel.findOne.mockReturnValue({
        populate: jest.fn().mockReturnValue({
          exec: jest.fn().mockResolvedValue(mockTransaction),
        }),
      });

      const result = await service.getTransactionById(
        'transaction123',
        'user123',
      );

      expect(result).toEqual(mockTransaction);
      expect(transactionModel.findOne).toHaveBeenCalledWith({
        _id: 'transaction123',
        user: 'user123',
      });
    });

    it('should throw NotFoundException if transaction not found', async () => {
      transactionModel.findOne.mockReturnValue({
        populate: jest.fn().mockReturnValue({
          exec: jest.fn().mockResolvedValue(null),
        }),
      });

      await expect(
        service.getTransactionById('nonexistent', 'user123'),
      ).rejects.toThrow(NotFoundException);
    });
  });
});
