import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import { Membership, MembershipTier } from './membership.schema';

export type UserDocument = User & Document;

@Schema({ timestamps: true })
export class User {
  @Prop({ required: true, unique: true })
  email: string;

  @Prop({ required: true })
  password: string;

  @Prop({ required: true })
  firstName: string;

  @Prop({ required: true })
  lastName: string;

  @Prop({ type: Types.ObjectId, ref: 'Membership' })
  membership?: Types.ObjectId | Membership;

  @Prop({
    required: true,
    enum: MembershipTier,
    default: MembershipTier.BRONZE,
  })
  membershipTier: MembershipTier;

  @Prop({ default: true })
  isActive: boolean;

  @Prop({ default: Date.now })
  lastLogin?: Date;

  @Prop({ default: 0 })
  totalPurchases: number;

  @Prop({ default: 0 })
  totalSavings: number;
}

export const UserSchema = SchemaFactory.createForClass(User);
