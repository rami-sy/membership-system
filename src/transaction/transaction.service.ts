import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import {
  Transaction,
  TransactionDocument,
  TransactionType,
} from '../schemas/transaction.schema';
import { User, UserDocument } from '../schemas/user.schema';
import { MembershipService } from '../membership/membership.service';
import {
  CreateTransactionDto,
  TransactionResponseDto,
} from '../dto/transaction.dto';

@Injectable()
export class TransactionService {
  constructor(
    @InjectModel(Transaction.name)
    private transactionModel: Model<TransactionDocument>,
    @InjectModel(User.name) private userModel: Model<UserDocument>,
    private membershipService: MembershipService,
  ) {}

  async createTransaction(
    userId: string,
    createTransactionDto: CreateTransactionDto,
  ): Promise<TransactionResponseDto> {
    const { amount, type, productName, category, description } =
      createTransactionDto;

    // Find the user (make sure they exist)
    const user = await this.userModel.findById(userId);
    if (!user) {
      throw new NotFoundException('User not found');
    }

    // Calculate rebate (only for purchases, not membership fees)
    const isPurchase = type === TransactionType.PURCHASE;
    const rebateCalculation = await this.membershipService.calculateRebate(
      amount,
      user.membershipTier,
      isPurchase,
    );

    // Create transaction record in database
    const transaction = await this.transactionModel.create({
      user: userId,
      amount,
      type,
      userMembershipTier: user.membershipTier,
      rebateAmount: rebateCalculation.rebateAmount,
      rebatePercentage: rebateCalculation.rebatePercentage,
      finalAmount: rebateCalculation.finalAmount,
      productName,
      category,
      description,
      status: 'completed',
    });

    // Update user statistics
    if (isPurchase) {
      user.totalPurchases += rebateCalculation.finalAmount;
      user.totalSavings += rebateCalculation.rebateAmount;
      await user.save();
    }

    return {
      id: (transaction._id as any).toString(),
      amount: transaction.amount,
      type: transaction.type,
      rebateAmount: transaction.rebateAmount,
      rebatePercentage: transaction.rebatePercentage,
      finalAmount: transaction.finalAmount,
      userMembershipTier: transaction.userMembershipTier,
      createdAt: (transaction as any).createdAt,
    };
  }

  // Maybe add pagination or filters here in the future
  async getUserTransactions(
    userId: string,
    limit: number = 10,
    skip: number = 0,
  ): Promise<{
    transactions: TransactionResponseDto[];
    total: number;
    totalSavings: number;
  }> {
    const user = await this.userModel.findById(userId);
    if (!user) {
      throw new NotFoundException('User not found');
    }

    const [transactions, total] = await Promise.all([
      this.transactionModel
        .find({ user: userId })
        .sort({ createdAt: -1 })
        .limit(limit)
        .skip(skip)
        .exec(),
      this.transactionModel.countDocuments({ user: userId }),
    ]);

    const totalSavings = await this.transactionModel.aggregate([
      { $match: { user: user._id, type: TransactionType.PURCHASE } },
      { $group: { _id: null, totalSavings: { $sum: '$rebateAmount' } } },
    ]);

    return {
      transactions: transactions.map((transaction) => ({
        id: (transaction._id as any).toString(),
        amount: transaction.amount,
        type: transaction.type,
        rebateAmount: transaction.rebateAmount,
        rebatePercentage: transaction.rebatePercentage,
        finalAmount: transaction.finalAmount,
        userMembershipTier: transaction.userMembershipTier,
        createdAt: (transaction as any).createdAt,
      })),
      total,
      totalSavings: totalSavings[0]?.totalSavings || 0,
    };
  }

  async getTransactionById(
    transactionId: string,
    userId: string,
  ): Promise<TransactionDocument> {
    const transaction = await this.transactionModel
      .findOne({ _id: transactionId, user: userId })
      .populate('user', 'firstName lastName email membershipTier')
      .exec();

    if (!transaction) {
      throw new NotFoundException('Transaction not found');
    }

    return transaction;
  }

  async simulatePurchase(
    userId: string,
    amount: number,
  ): Promise<{
    originalAmount: number;
    membershipTier: string;
    rebatePercentage: number;
    rebateAmount: number;
    finalAmount: number;
    savings: string;
  }> {
    const user = await this.userModel.findById(userId);
    if (!user) {
      throw new NotFoundException('User not found');
    }

    const rebateCalculation = await this.membershipService.calculateRebate(
      amount,
      user.membershipTier,
      true, // This is a purchase
    );

    return {
      originalAmount: amount,
      membershipTier: user.membershipTier,
      rebatePercentage: rebateCalculation.rebatePercentage,
      rebateAmount: rebateCalculation.rebateAmount,
      finalAmount: rebateCalculation.finalAmount,
      savings: `You save $${rebateCalculation.rebateAmount} with your ${user.membershipTier} membership!`,
    };
  }

  async getTransactionStats(userId: string): Promise<{
    totalTransactions: number;
    totalSpent: number;
    totalSaved: number;
    averageTransactionAmount: number;
    membershipTier: string;
  }> {
    const user = await this.userModel.findById(userId);
    if (!user) {
      throw new NotFoundException('User not found');
    }

    const stats = await this.transactionModel.aggregate([
      { $match: { user: user._id } },
      {
        $group: {
          _id: null,
          totalTransactions: { $sum: 1 },
          totalSpent: { $sum: '$finalAmount' },
          totalSaved: { $sum: '$rebateAmount' },
          averageAmount: { $avg: '$amount' },
        },
      },
    ]);

    const result = stats[0] || {
      totalTransactions: 0,
      totalSpent: 0,
      totalSaved: 0,
      averageAmount: 0,
    };

    return {
      totalTransactions: result.totalTransactions,
      totalSpent: Math.round(result.totalSpent * 100) / 100,
      totalSaved: Math.round(result.totalSaved * 100) / 100,
      averageTransactionAmount: Math.round(result.averageAmount * 100) / 100,
      membershipTier: user.membershipTier,
    };
  }
}
