import {
  Controller,
  Get,
  Post,
  UseGuards,
  Request,
  Param,
  Body,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiBody,
} from '@nestjs/swagger';
import { MembershipService } from './membership.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { MembershipTier } from '../schemas/membership.schema';
import {
  UpgradeMembershipDto,
  CalculateRebateDto,
} from '../dto/membership.dto';

@ApiTags('Membership')
@Controller('membership')
export class MembershipController {
  constructor(private membershipService: MembershipService) {}

  @Get('tiers')
  @ApiOperation({ summary: 'Get all available membership tiers' })
  @ApiResponse({
    status: 200,
    description: 'Membership tiers retrieved successfully',
  })
  async getAllMemberships() {
    return this.membershipService.getAllMemberships();
  }

  @Get('stats')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get user membership statistics' })
  @ApiResponse({
    status: 200,
    description: 'Membership statistics retrieved successfully',
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'User not found' })
  async getMembershipStats(@Request() req: { user: { _id: string } }) {
    return this.membershipService.getMembershipStats(req.user._id);
  }

  @Post('upgrade')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Upgrade user membership tier',
    description:
      'Upgrade user membership to a higher tier (bronze -> silver -> gold)',
  })
  @ApiBody({
    type: UpgradeMembershipDto,
    description: 'New membership tier to upgrade to',
  })
  @ApiResponse({ status: 200, description: 'Membership upgraded successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({
    status: 404,
    description: 'User or membership tier not found',
  })
  async upgradeMembership(
    @Request() req: { user: { _id: string } },
    @Body() upgradeDto: UpgradeMembershipDto,
  ) {
    const updatedUser = await this.membershipService.upgradeMembership(
      req.user._id,
      upgradeDto.newTier,
    );

    return {
      message: 'Membership upgraded successfully',
      user: {
        id: updatedUser._id,
        email: updatedUser.email,
        firstName: updatedUser.firstName,
        lastName: updatedUser.lastName,
        membershipTier: updatedUser.membershipTier,
      },
    };
  }

  @Get('tier/:tier')
  @ApiOperation({ summary: 'Get membership details by tier' })
  @ApiResponse({
    status: 200,
    description: 'Membership tier details retrieved successfully',
  })
  @ApiResponse({ status: 404, description: 'Membership tier not found' })
  async getMembershipByTier(@Param('tier') tier: MembershipTier) {
    return this.membershipService.getMembershipByTier(tier);
  }

  @Post('calculate-rebate')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Calculate rebate for a given amount',
    description:
      'Calculate potential rebate amount based on user membership tier and transaction amount',
  })
  @ApiBody({
    type: CalculateRebateDto,
    description: 'Amount to calculate rebate for',
  })
  @ApiResponse({ status: 200, description: 'Rebate calculated successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async calculateRebate(
    @Request() req: { user: { membershipTier: MembershipTier } },
    @Body() calculateRebateDto: CalculateRebateDto,
  ) {
    const { amount, isPurchase = true } = calculateRebateDto;
    return this.membershipService.calculateRebate(
      amount,
      req.user.membershipTier,
      isPurchase,
    );
  }
}
