import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import {
  Membership,
  MembershipDocument,
  MembershipTier,
  MEMBERSHIP_REBATES,
} from '../schemas/membership.schema';
import { User, UserDocument } from '../schemas/user.schema';

@Injectable()
export class MembershipService {
  constructor(
    @InjectModel(Membership.name)
    private membershipModel: Model<MembershipDocument>,
    @InjectModel(User.name) private userModel: Model<UserDocument>,
  ) {}

  async createDefaultMemberships(): Promise<MembershipDocument[]> {
    const memberships: MembershipDocument[] = [];

    // Create default membership tiers if they don't exist
    for (const [tier, rebatePercentage] of Object.entries(MEMBERSHIP_REBATES)) {
      const existingMembership = await this.membershipModel.findOne({ tier });

      console.log({
        existingMembership,
        tier,
        rebatePercentage,
      });

      if (!existingMembership) {
        const membership = await this.membershipModel.create({
          tier: tier as MembershipTier,
          rebatePercentage,
          name: tier.charAt(0).toUpperCase() + tier.slice(1),
          description: `${tier.charAt(0).toUpperCase() + tier.slice(1)} membership tier with ${rebatePercentage}% rebate`,
        });
        memberships.push(membership);
      }
    }

    return memberships;
  }

  async getAllMemberships(): Promise<MembershipDocument[]> {
    return this.membershipModel.find({ isActive: true }).exec();
  }

  async getMembershipByTier(tier: MembershipTier): Promise<MembershipDocument> {
    const membership = await this.membershipModel.findOne({
      tier,
      isActive: true,
    });

    if (!membership) {
      throw new NotFoundException(`Membership tier ${tier} not found`);
    }
    return membership;
  }

  async calculateRebate(
    amount: number,
    membershipTier: MembershipTier,
    isPurchase: boolean = true,
  ): Promise<{
    rebateAmount: number;
    rebatePercentage: number;
    finalAmount: number;
  }> {
    // Rebates only apply to purchasess, not membership fees (this is important!)
    if (!isPurchase) {
      return {
        rebateAmount: 0,
        rebatePercentage: 0,
        finalAmount: amount,
      };
    }

    const rebatePercentage = MEMBERSHIP_REBATES[membershipTier];
    const rebateAmount = (amount * rebatePercentage) / 100;
    const finalAmount = amount - rebateAmount;

    return {
      rebateAmount: Math.round(rebateAmount * 100) / 100, // Round to 2 decimal places for currency
      rebatePercentage,
      finalAmount: Math.round(finalAmount * 100) / 100,
    };
  }

  async upgradeMembership(
    userId: string,
    newTier: MembershipTier,
  ): Promise<UserDocument> {
    const user = await this.userModel.findById(userId);
    console.log('User found:', user);
    if (!user) {
      throw new NotFoundException('User not found');
    }

    const newMembership = await this.getMembershipByTier(newTier);

    user.membership = newMembership._id as any;

    user.membershipTier = newTier;

    return user.save();
  }

  async getMembershipStats(userId: string): Promise<{
    currentTier: MembershipTier;
    totalSavings: number;
    totalPurchases: number;
    availableUpgrades: MembershipTier[];
  }> {
    const user = await this.userModel.findById(userId).populate('membership');
    if (!user) {
      throw new NotFoundException('User not found');
    }

    const allTiers = Object.values(MembershipTier);
    const currentTierIndex = allTiers.indexOf(user.membershipTier);
    const availableUpgrades = allTiers.slice(currentTierIndex + 1);

    return {
      currentTier: user.membershipTier,
      totalSavings: user.totalSavings,
      totalPurchases: user.totalPurchases,
      availableUpgrades,
    };
  }
}
