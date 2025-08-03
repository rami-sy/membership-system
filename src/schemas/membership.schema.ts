import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export enum MembershipTier {
  BRONZE = 'bronze',
  SILVER = 'silver',
  GOLD = 'gold',
}

export type MembershipDocument = Membership & Document;

@Schema({ timestamps: true })
export class Membership {
  @Prop({ required: true, enum: MembershipTier })
  tier: MembershipTier;

  @Prop({ required: true })
  rebatePercentage: number;

  @Prop({ required: true })
  name: string;

  @Prop()
  description?: string;

  @Prop({ default: true })
  isActive: boolean;
}

export const MembershipSchema = SchemaFactory.createForClass(Membership);

// Define the rebate percentages for each tier
export const MEMBERSHIP_REBATES: Record<MembershipTier, number> = {
  [MembershipTier.BRONZE]: 0.0, // 0%
  [MembershipTier.SILVER]: 1.5, // 1.5%
  [MembershipTier.GOLD]: 2.0, // 2.0%
};
