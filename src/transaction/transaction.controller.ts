import {
  Controller,
  Post,
  Get,
  Body,
  UseGuards,
  Request,
  Param,
  Query,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiQuery,
  ApiBody,
} from '@nestjs/swagger';
import { TransactionService } from './transaction.service';
import {
  CreateTransactionDto,
  TransactionResponseDto,
  SimulatePurchaseDto,
} from '../dto/transaction.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@ApiTags('Transactions')
@Controller('transactions')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class TransactionController {
  constructor(private transactionService: TransactionService) {}

  @Post()
  @ApiOperation({
    summary: 'Create a new transaction with rebate calculation',
    description:
      'Create a new transaction and automatically calculate rebate based on user membership tier',
  })
  @ApiBody({
    type: CreateTransactionDto,
    description: 'Transaction data with amount and type',
  })
  @ApiResponse({
    status: 201,
    description: 'Transaction created successfully',
    type: TransactionResponseDto,
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'User not found' })
  async createTransaction(
    @Request() req: { user: { _id: string } },
    @Body() createTransactionDto: CreateTransactionDto,
  ): Promise<TransactionResponseDto> {
    return this.transactionService.createTransaction(
      req.user._id,
      createTransactionDto,
    );
  }

  @Get()
  @ApiOperation({ summary: 'Get user transactions with pagination' })
  @ApiQuery({
    name: 'limit',
    required: false,
    type: Number,
    description: 'Number of transactions to return',
  })
  @ApiQuery({
    name: 'skip',
    required: false,
    type: Number,
    description: 'Number of transactions to skip',
  })
  @ApiResponse({
    status: 200,
    description: 'Transactions retrieved successfully',
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async getUserTransactions(
    @Request() req: { user: { _id: string } },
    @Query('limit') limit: string = '10',
    @Query('skip') skip: string = '0',
  ) {
    return this.transactionService.getUserTransactions(
      req.user._id,
      parseInt(limit, 10),
      parseInt(skip, 10),
    );
  }

  @Get('stats')
  @ApiOperation({ summary: 'Get user transaction statistics' })
  @ApiResponse({
    status: 200,
    description: 'Transaction statistics retrieved successfully',
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async getTransactionStats(@Request() req: { user: { _id: string } }) {
    return this.transactionService.getTransactionStats(req.user._id);
  }

  @Post('simulate')
  @ApiOperation({
    summary: 'Simulate a purchase to see potential savings',
    description:
      'Simulate a purchase to calculate potential rebate without creating an actual transaction',
  })
  @ApiBody({
    type: SimulatePurchaseDto,
    description: 'Simulation data with amount and optional product name',
  })
  @ApiResponse({ status: 200, description: 'Purchase simulation completed' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async simulatePurchase(
    @Request() req: { user: { _id: string } },
    @Body() simulateDto: SimulatePurchaseDto,
  ) {
    return this.transactionService.simulatePurchase(
      req.user._id,
      simulateDto.amount,
    );
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a specific transaction by ID' })
  @ApiResponse({
    status: 200,
    description: 'Transaction retrieved successfully',
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Transaction not found' })
  async getTransactionById(
    @Request() req: { user: { _id: string } },
    @Param('id') transactionId: string,
  ) {
    return this.transactionService.getTransactionById(
      transactionId,
      req.user._id,
    );
  }
}
