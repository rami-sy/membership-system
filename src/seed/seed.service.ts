import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import {
  Membership,
  MembershipDocument,
  MembershipTier,
  MEMBERSHIP_REBATES,
} from '../schemas/membership.schema';

@Injectable()
export class SeedService implements OnModuleInit {
  private readonly logger = new Logger(SeedService.name);

  constructor(
    @InjectModel(Membership.name)
    private membershipModel: Model<MembershipDocument>,
  ) {}

  async onModuleInit() {
    await this.seedMemberships();
  }

  private async seedMemberships() {
    try {
      const membershipCount = await this.membershipModel.countDocuments();

      if (membershipCount === 0) {
        this.logger.log('Seeding default memberships...');

        const memberships = Object.entries(MEMBERSHIP_REBATES).map(
          ([tier, rebatePercentage]) => ({
            tier: tier as MembershipTier,
            rebatePercentage,
            name: tier.charAt(0).toUpperCase() + tier.slice(1),
            description: `${tier.charAt(0).toUpperCase() + tier.slice(1)} membership tier with ${rebatePercentage}% rebate on purchases`,
            isActive: true,
          }),
        );

        await this.membershipModel.insertMany(memberships);
        this.logger.log('Default memberships seeded successfully');
      } else {
        this.logger.log('Memberships already exist, skipping seeding');
      }
    } catch (error) {
      this.logger.error('Error seeding memberships:', error);
    }
  }
}
