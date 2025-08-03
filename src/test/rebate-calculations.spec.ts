import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import { MembershipService } from '../membership/membership.service';
import { User } from '../schemas/user.schema';
import { Membership } from '../schemas/membership.schema';
import { MembershipTier } from '../schemas/membership.schema';

describe('Rebate Calculations', () => {
  let membershipService: MembershipService;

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

    membershipService = module.get<MembershipService>(MembershipService);
  });

  describe('Bronze Tier Rebate Calculations', () => {
    it('should return 0% rebate for any purchase amount', async () => {
      const testAmounts = [0, 1, 10, 100, 1000, 10000];

      for (const amount of testAmounts) {
        const result = await membershipService.calculateRebate(
          amount,
          MembershipTier.BRONZE,
          true, // isPurchase
        );

        expect(result.rebateAmount).toBe(0);
        expect(result.rebatePercentage).toBe(0);
        expect(result.finalAmount).toBe(amount);
      }
    });

    it('should handle decimal amounts correctly', async () => {
      const testCases = [
        { amount: 99.99, expectedFinal: 99.99 },
        { amount: 0.01, expectedFinal: 0.01 },
        { amount: 100.5, expectedFinal: 100.5 },
      ];

      for (const testCase of testCases) {
        const result = await membershipService.calculateRebate(
          testCase.amount,
          MembershipTier.BRONZE,
          true,
        );

        expect(result.rebateAmount).toBe(0);
        expect(result.finalAmount).toBe(testCase.expectedFinal);
      }
    });
  });

  describe('Silver Tier Rebate Calculations', () => {
    it('should return 1.5% rebate for purchases', async () => {
      const testCases = [
        { amount: 100, expectedRebate: 1.5, expectedFinal: 98.5 },
        { amount: 200, expectedRebate: 3, expectedFinal: 197 },
        { amount: 1000, expectedRebate: 15, expectedFinal: 985 },
        { amount: 50, expectedRebate: 0.75, expectedFinal: 49.25 },
      ];

      for (const testCase of testCases) {
        const result = await membershipService.calculateRebate(
          testCase.amount,
          MembershipTier.SILVER,
          true, // isPurchase
        );

        expect(result.rebateAmount).toBe(testCase.expectedRebate);
        expect(result.rebatePercentage).toBe(1.5);
        expect(result.finalAmount).toBe(testCase.expectedFinal);
      }
    });

    it('should round rebate amounts to 2 decimal places', async () => {
      const testCases = [
        { amount: 33.33, expectedRebate: 0.5, expectedFinal: 32.83 },
        { amount: 66.66, expectedRebate: 1, expectedFinal: 65.66 },
        { amount: 99.99, expectedRebate: 1.5, expectedFinal: 98.49 },
      ];

      for (const testCase of testCases) {
        const result = await membershipService.calculateRebate(
          testCase.amount,
          MembershipTier.SILVER,
          true,
        );

        expect(result.rebateAmount).toBe(testCase.expectedRebate);
        expect(result.finalAmount).toBe(testCase.expectedFinal);
      }
    });
  });

  describe('Gold Tier Rebate Calculations', () => {
    it('should return 2% rebate for purchases', async () => {
      const testCases = [
        { amount: 100, expectedRebate: 2, expectedFinal: 98 },
        { amount: 200, expectedRebate: 4, expectedFinal: 196 },
        { amount: 1000, expectedRebate: 20, expectedFinal: 980 },
        { amount: 50, expectedRebate: 1, expectedFinal: 49 },
      ];

      for (const testCase of testCases) {
        const result = await membershipService.calculateRebate(
          testCase.amount,
          MembershipTier.GOLD,
          true, // isPurchase
        );

        expect(result.rebateAmount).toBe(testCase.expectedRebate);
        expect(result.rebatePercentage).toBe(2);
        expect(result.finalAmount).toBe(testCase.expectedFinal);
      }
    });

    it('should handle large amounts correctly', async () => {
      const largeAmount = 1000000; // 1 million
      const expectedRebate = 20000; // 2% of 1 million
      const expectedFinal = 980000; // 1 million - 20k

      const result = await membershipService.calculateRebate(
        largeAmount,
        MembershipTier.GOLD,
        true,
      );

      expect(result.rebateAmount).toBe(expectedRebate);
      expect(result.rebatePercentage).toBe(2);
      expect(result.finalAmount).toBe(expectedFinal);
    });
  });

  describe('Membership Fee Rebate Logic', () => {
    it('should not apply rebate for membership fees regardless of tier', async () => {
      const tiers = [
        MembershipTier.BRONZE,
        MembershipTier.SILVER,
        MembershipTier.GOLD,
      ];
      const testAmount = 100;

      for (const tier of tiers) {
        const result = await membershipService.calculateRebate(
          testAmount,
          tier,
          false, // isPurchase = false (membership fee)
        );

        expect(result.rebateAmount).toBe(0);
        expect(result.rebatePercentage).toBe(0);
        expect(result.finalAmount).toBe(testAmount);
      }
    });

    it('should apply rebate for purchases but not fees for same tier', async () => {
      const testAmount = 100;
      const tier = MembershipTier.SILVER;

      // Test purchase (should have rebate)
      const purchaseResult = await membershipService.calculateRebate(
        testAmount,
        tier,
        true, // isPurchase
      );

      expect(purchaseResult.rebateAmount).toBe(1.5);
      expect(purchaseResult.finalAmount).toBe(98.5);

      // Test membership fee (should not have rebate)
      const feeResult = await membershipService.calculateRebate(
        testAmount,
        tier,
        false, // isPurchase = false
      );

      expect(feeResult.rebateAmount).toBe(0);
      expect(feeResult.finalAmount).toBe(100);
    });
  });

  describe('Edge Cases and Error Handling', () => {
    it('should handle zero amount correctly', async () => {
      const tiers = [
        MembershipTier.BRONZE,
        MembershipTier.SILVER,
        MembershipTier.GOLD,
      ];

      for (const tier of tiers) {
        const result = await membershipService.calculateRebate(0, tier, true);

        expect(result.rebateAmount).toBe(0);
        expect(result.finalAmount).toBe(0);
      }
    });

    it('should handle very small amounts', async () => {
      const smallAmount = 0.01;
      const silverResult = await membershipService.calculateRebate(
        smallAmount,
        MembershipTier.SILVER,
        true,
      );

      expect(silverResult.rebateAmount).toBe(0); // 1.5% of 0.01 = 0.00015, rounded to 0
      expect(silverResult.finalAmount).toBe(0.01);

      const goldResult = await membershipService.calculateRebate(
        smallAmount,
        MembershipTier.GOLD,
        true,
      );

      expect(goldResult.rebateAmount).toBe(0); // 2% of 0.01 = 0.0002, rounded to 0
      expect(goldResult.finalAmount).toBe(0.01);
    });

    it('should handle negative amounts gracefully', async () => {
      const negativeAmount = -100;

      // The service calculates rebate for negative amounts but this should be validated at controller level
      const result = await membershipService.calculateRebate(
        negativeAmount,
        MembershipTier.SILVER,
        true,
      );

      // Verify the calculation works (even for negative values)
      expect(result.rebateAmount).toBe(-1.5); // 1.5% of -100
      expect(result.finalAmount).toBe(-98.5); // -100 + 1.5
    });

    it('should handle very large amounts without overflow', async () => {
      const largeAmount = Number.MAX_SAFE_INTEGER;

      // This should not cause overflow or precision issues
      const result = await membershipService.calculateRebate(
        largeAmount,
        MembershipTier.GOLD,
        true,
      );

      expect(result.rebateAmount).toBeGreaterThan(0);
      expect(result.finalAmount).toBeLessThan(largeAmount);
      expect(result.finalAmount).toBeGreaterThan(0);
    });
  });

  describe('Precision and Rounding', () => {
    it('should round rebate amounts to 2 decimal places', async () => {
      const testCases = [
        { amount: 100.123, tier: MembershipTier.SILVER, expectedRebate: 1.5 },
        { amount: 100.456, tier: MembershipTier.GOLD, expectedRebate: 2.01 },
        { amount: 99.999, tier: MembershipTier.SILVER, expectedRebate: 1.5 },
      ];

      for (const testCase of testCases) {
        const result = await membershipService.calculateRebate(
          testCase.amount,
          testCase.tier,
          true,
        );

        // Check that rebate amount is rounded to 2 decimal places
        const rebateString = result.rebateAmount.toString();
        const decimalPlaces = rebateString.includes('.')
          ? rebateString.split('.')[1].length
          : 0;

        expect(decimalPlaces).toBeLessThanOrEqual(2);
      }
    });

    it('should maintain precision in final amounts', async () => {
      const testAmount = 100.55;
      const silverResult = await membershipService.calculateRebate(
        testAmount,
        MembershipTier.SILVER,
        true,
      );

      // 1.5% of 100.55 = 1.50825, rounded to 1.51
      expect(silverResult.rebateAmount).toBe(1.51);
      expect(silverResult.finalAmount).toBe(99.04); // 100.55 - 1.51
    });
  });

  describe('Business Logic Validation', () => {
    it('should ensure final amount is always less than or equal to original amount for purchases', async () => {
      const testAmounts = [1, 10, 100, 1000];
      const tiers = [
        MembershipTier.BRONZE,
        MembershipTier.SILVER,
        MembershipTier.GOLD,
      ];

      for (const amount of testAmounts) {
        for (const tier of tiers) {
          const result = await membershipService.calculateRebate(
            amount,
            tier,
            true,
          );

          expect(result.finalAmount).toBeLessThanOrEqual(amount);
          expect(result.rebateAmount).toBeGreaterThanOrEqual(0);
        }
      }
    });

    it('should ensure rebate percentage matches tier expectations', async () => {
      const expectedPercentages = {
        [MembershipTier.BRONZE]: 0,
        [MembershipTier.SILVER]: 1.5,
        [MembershipTier.GOLD]: 2.0,
      };

      for (const [tier, expectedPercentage] of Object.entries(
        expectedPercentages,
      )) {
        const result = await membershipService.calculateRebate(
          100,
          tier as MembershipTier,
          true,
        );
        expect(result.rebatePercentage).toBe(expectedPercentage);
      }
    });

    it('should calculate rebate as percentage of original amount', async () => {
      const testAmount = 100;
      const silverResult = await membershipService.calculateRebate(
        testAmount,
        MembershipTier.SILVER,
        true,
      );

      const expectedRebate = (testAmount * 1.5) / 100;
      expect(silverResult.rebateAmount).toBe(expectedRebate);
    });
  });
});
