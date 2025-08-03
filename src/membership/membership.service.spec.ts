import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import { MembershipService } from './membership.service';
import { User, UserDocument } from '../schemas/user.schema';
import { Membership, MembershipDocument } from '../schemas/membership.schema';
import { MembershipTier } from '../schemas/membership.schema';
import { NotFoundException } from '@nestjs/common';

describe('MembershipService', () => {
  let service: MembershipService;
  let userModel: any;
  let membershipModel: any;

  const mockMemberships: Partial<MembershipDocument>[] = [
    {
      _id: 'bronze123',
      tier: MembershipTier.BRONZE,
      rebatePercentage: 0,
      name: 'Bronze',
      description: 'Basic membership',
    },
    {
      _id: 'silver123',
      tier: MembershipTier.SILVER,
      rebatePercentage: 1.5,
      name: 'Silver',
      description: 'Premium membership',
    },
    {
      _id: 'gold123',
      tier: MembershipTier.GOLD,
      rebatePercentage: 2.0,
      name: 'Gold',
      description: 'VIP membership',
    },
  ];

  const mockUser: Partial<UserDocument> = {
    _id: 'user123',
    email: 'test@example.com',
    firstName: 'Test',
    lastName: 'User',
    membershipTier: MembershipTier.BRONZE,
    totalPurchases: 1000,
    totalSavings: 0,
    isActive: true,
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MembershipService,
        {
          provide: getModelToken(User.name),
          useValue: {
            findById: jest.fn(),
            findByIdAndUpdate: jest.fn(),
          },
        },
        {
          provide: getModelToken(Membership.name),
          useValue: {
            find: jest.fn().mockReturnValue({
              exec: jest.fn(),
            }),
            findOne: jest.fn(),
            create: jest.fn(),
          },
        },
      ],
    }).compile();

    service = module.get<MembershipService>(MembershipService);
    userModel = module.get(getModelToken(User.name));
    membershipModel = module.get(getModelToken(Membership.name));
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('getAllMemberships', () => {
    it('should return all membership tiers', async () => {
      membershipModel.find.mockReturnValue({
        exec: jest.fn().mockResolvedValue(mockMemberships),
      });

      const result = await service.getAllMemberships();

      expect(result).toHaveLength(3);
      expect(result[0]).toHaveProperty('tier', MembershipTier.BRONZE);
      expect(result[1]).toHaveProperty('tier', MembershipTier.SILVER);
      expect(result[2]).toHaveProperty('tier', MembershipTier.GOLD);
    });
  });

  describe('getMembershipStats', () => {
    it('should return user membership statistics', async () => {
      const mockPopulate = jest.fn().mockResolvedValue(mockUser);
      userModel.findById.mockReturnValue({
        populate: mockPopulate,
      });

      const result = await service.getMembershipStats('user123');

      expect(result).toHaveProperty('currentTier', MembershipTier.BRONZE);
      expect(result).toHaveProperty('totalSavings', 0);
      expect(result).toHaveProperty('totalPurchases', 1000);
      expect(result).toHaveProperty('availableUpgrades');
      expect(Array.isArray(result.availableUpgrades)).toBe(true);
    });

    it('should throw NotFoundException if user not found', async () => {
      const mockPopulate = jest.fn().mockResolvedValue(null);
      userModel.findById.mockReturnValue({
        populate: mockPopulate,
      });

      await expect(service.getMembershipStats('nonexistent')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('upgradeMembership', () => {
    it('should upgrade user membership successfully', async () => {
      const updatedUser = {
        ...mockUser,
        membershipTier: MembershipTier.SILVER,
      };
      const mockUserWithSave = {
        ...mockUser,
        save: jest.fn().mockResolvedValue(updatedUser),
      };
      userModel.findById.mockResolvedValue(mockUserWithSave);
      membershipModel.findOne.mockResolvedValue(mockMemberships[1]); // Silver membership

      const result = await service.upgradeMembership(
        'user123',
        MembershipTier.SILVER,
      );

      expect(result).toEqual(updatedUser);
    });

    it('should throw NotFoundException if user not found', async () => {
      userModel.findById.mockResolvedValue(null);

      await expect(
        service.upgradeMembership('nonexistent', MembershipTier.SILVER),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('getMembershipByTier', () => {
    it('should return membership by tier', async () => {
      const bronzeMembership = mockMemberships[0];
      membershipModel.findOne.mockResolvedValue(bronzeMembership);

      const result = await service.getMembershipByTier(MembershipTier.BRONZE);

      expect(result).toEqual(bronzeMembership);
      expect(membershipModel.findOne).toHaveBeenCalledWith({
        tier: MembershipTier.BRONZE,
        isActive: true,
      });
    });

    it('should throw NotFoundException if membership not found', async () => {
      membershipModel.findOne.mockResolvedValue(null);

      await expect(
        service.getMembershipByTier(MembershipTier.BRONZE),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('calculateRebate', () => {
    it('should calculate rebate for Bronze tier (0%)', async () => {
      const result = await service.calculateRebate(
        100,
        MembershipTier.BRONZE,
        true,
      );

      expect(result.rebateAmount).toBe(0);
      expect(result.rebatePercentage).toBe(0);
      expect(result.finalAmount).toBe(100);
    });

    it('should calculate rebate for Silver tier (1.5%)', async () => {
      const result = await service.calculateRebate(
        100,
        MembershipTier.SILVER,
        true,
      );

      expect(result.rebateAmount).toBe(1.5);
      expect(result.rebatePercentage).toBe(1.5);
      expect(result.finalAmount).toBe(98.5);
    });

    it('should calculate rebate for Gold tier (2%)', async () => {
      const result = await service.calculateRebate(
        100,
        MembershipTier.GOLD,
        true,
      );

      expect(result.rebateAmount).toBe(2);
      expect(result.rebatePercentage).toBe(2);
      expect(result.finalAmount).toBe(98);
    });

    it('should not apply rebate for non-purchase transactions', async () => {
      const result = await service.calculateRebate(
        100,
        MembershipTier.SILVER,
        false,
      );

      expect(result.rebateAmount).toBe(0);
      expect(result.rebatePercentage).toBe(0);
      expect(result.finalAmount).toBe(100);
    });

    it('should handle decimal amounts correctly', async () => {
      const result = await service.calculateRebate(
        99.99,
        MembershipTier.SILVER,
        true,
      );

      expect(result.rebateAmount).toBe(1.5); // 1.5% of 99.99
      expect(result.finalAmount).toBe(98.49);
    });
  });
});
