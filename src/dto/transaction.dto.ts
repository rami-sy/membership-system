import {
  IsNumber,
  IsString,
  IsEnum,
  IsOptional,
  Min,
  Max,
  IsPositive,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { TransactionType } from '../schemas/transaction.schema';

export class CreateTransactionDto {
  @ApiProperty({
    example: 100.5,
    description: 'Transaction amount (minimum 0.01, maximum 1,000,000)',
    minimum: 0.01,
    maximum: 1000000,
    format: 'float',
  })
  @IsNumber({}, { message: 'Amount must be a valid number' })
  @IsPositive({ message: 'Amount must be positive' })
  @Min(0.01, { message: 'Amount must be at least 0.01' })
  @Max(1000000, { message: 'Amount cannot exceed 1,000,000' })
  amount: number;

  @ApiProperty({
    example: TransactionType.PURCHASE,
    enum: TransactionType,
    description: 'Type of transaction',
  })
  @IsEnum(TransactionType)
  type: TransactionType;

  @ApiProperty({
    example: 'Premium Coffee Machine',
    required: false,
    description: 'Name of the product or service',
  })
  @IsOptional()
  @IsString()
  productName?: string;

  @ApiProperty({
    example: 'Electronics',
    required: false,
    description: 'Category of the transaction',
  })
  @IsOptional()
  @IsString()
  category?: string;

  @ApiProperty({
    example: 'Purchase of premium coffee machine',
    required: false,
    description: 'Additional description of the transaction',
  })
  @IsOptional()
  @IsString()
  description?: string;
}

export class TransactionResponseDto {
  @ApiProperty({ description: 'Transaction ID' })
  id: string;

  @ApiProperty({ description: 'Transaction amount' })
  amount: number;

  @ApiProperty({
    description: 'Transaction type',
    enum: ['purchase', 'membership_fee'],
  })
  type: TransactionType;

  @ApiProperty({ description: 'Calculated rebate amount' })
  rebateAmount: number;

  @ApiProperty({ description: 'Rebate percentage based on membership tier' })
  rebatePercentage: number;

  @ApiProperty({ description: 'Final amount after rebate' })
  finalAmount: number;

  @ApiProperty({ description: 'User membership tier at time of transaction' })
  userMembershipTier: string;

  @ApiProperty({ description: 'Transaction creation timestamp' })
  createdAt: Date;
}

export class SimulatePurchaseDto {
  @ApiProperty({
    description: 'Amount to simulate',
    example: 100.5,
    minimum: 0.01,
    format: 'float',
  })
  @IsNumber({}, { message: 'Amount must be a valid number' })
  @IsPositive({ message: 'Amount must be positive' })
  @Min(0.01, { message: 'Amount must be at least 0.01' })
  amount: number;

  @ApiProperty({
    description: 'Product name for simulation',
    example: 'Premium Coffee Machine',
    required: false,
  })
  @IsOptional()
  @IsString()
  productName?: string;
}
