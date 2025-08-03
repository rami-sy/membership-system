import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import { User } from './user.schema';
import { MembershipTier } from './membership.schema';

export enum TransactionType {
  PURCHASE = 'purchase',
  MEMBERSHIP_FEE = 'membership_fee',
}

export type TransactionDocument = Transaction & Document;

@Schema({ timestamps: true })
export class Transaction {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  user: Types.ObjectId | User;

  @Prop({ required: true })
  amount: number;

  @Prop({ required: true, enum: TransactionType })
  type: TransactionType;

  @Prop({ required: true, enum: MembershipTier })
  userMembershipTier: MembershipTier;

  @Prop({ default: 0 })
  rebateAmount: number;

  @Prop({ default: 0 })
  rebatePercentage: number;

  @Prop({ required: true })
  finalAmount: number;

  @Prop()
  description?: string;

  @Prop({ default: 'completed' })
  status: string;

  @Prop()
  productName?: string;

  @Prop()
  category?: string;
}

export const TransactionSchema = SchemaFactory.createForClass(Transaction);
