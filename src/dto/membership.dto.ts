import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsNumber, IsOptional, IsBoolean } from 'class-validator';
import { MembershipTier } from '../schemas/membership.schema';

export class UpgradeMembershipDto {
  @ApiProperty({
    description: 'New membership tier to upgrade to',
    enum: MembershipTier,
    example: 'gold',
    minimum: 0,
  })
  @IsEnum(MembershipTier)
  newTier: MembershipTier;
}

export class CalculateRebateDto {
  @ApiProperty({
    description: 'Amount to calculate rebate for',
    example: 100,
    minimum: 0.01,
    format: 'float',
  })
  @IsNumber()
  amount: number;

  @ApiProperty({
    description:
      'Whether this is a purchase transaction (affects rebate calculation)',
    example: true,
    required: false,
    default: true,
  })
  @IsOptional()
  @IsBoolean()
  isPurchase?: boolean;
}
