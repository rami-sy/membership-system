import { Test, TestingModule } from '@nestjs/testing';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { getModelToken } from '@nestjs/mongoose';
import { AuthService } from './auth.service';
import { User, UserDocument } from '../schemas/user.schema';
import { Membership } from '../schemas/membership.schema';
import { RegisterDto, LoginDto } from '../dto/auth.dto';
import { MembershipTier } from '../schemas/membership.schema';
import { UnauthorizedException, ConflictException } from '@nestjs/common';

// Mock bcryptjs
jest.mock('bcryptjs', () => ({
  hash: jest.fn().mockResolvedValue('hashedPassword'),
  compare: jest.fn().mockResolvedValue(true),
}));

// eslint-disable-next-line @typescript-eslint/no-unused-vars
import * as bcrypt from 'bcryptjs';

describe('AuthService', () => {
  let service: AuthService;
  let jwtService: JwtService;

  let userModel: any;
  let membershipModel: any;

  const mockUser: Partial<UserDocument> = {
    _id: 'user123',
    email: 'test@example.com',
    password: '$2b$12$test.hash.for.password123', // Hashed password
    firstName: 'Test',
    lastName: 'User',
    membershipTier: MembershipTier.BRONZE,
    totalPurchases: 0,
    totalSavings: 0,
    isActive: true,
  };

  const mockMembership = {
    _id: 'membership123',
    tier: MembershipTier.BRONZE,
    rebatePercentage: 0,
    name: 'Bronze',
    description: 'Bronze membership tier',
    isActive: true,
  };

  const mockUserWithMembership = {
    ...mockUser,
    membership: mockMembership,
    save: jest.fn().mockResolvedValue(mockUser),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        {
          provide: JwtService,
          useValue: {
            sign: jest.fn().mockReturnValue('mock.jwt.token'),
          },
        },
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn().mockReturnValue(12), // Return number for bcrypt rounds
          },
        },
        {
          provide: getModelToken(User.name),
          useValue: {
            findOne: jest.fn(),
            create: jest.fn(),
            findById: jest.fn(),
          },
        },
        {
          provide: getModelToken(Membership.name),
          useValue: {
            findOne: jest.fn(),
            create: jest.fn(),
          },
        },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
    jwtService = module.get<JwtService>(JwtService);

    userModel = module.get(getModelToken(User.name));
    membershipModel = module.get(getModelToken(Membership.name));
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('register', () => {
    const registerDto: RegisterDto = {
      email: 'test@example.com',
      password: 'TestPass123',
      firstName: 'Test',
      lastName: 'User',
      membershipTier: MembershipTier.BRONZE,
    };

    it('should register a new user successfully', async () => {
      // Mock existing user check
      userModel.findOne.mockResolvedValue(null);

      // Mock membership find/create
      membershipModel.findOne.mockResolvedValue(mockMembership);

      // Mock user creation
      userModel.create.mockResolvedValue(mockUser);

      const result = await service.register(registerDto);

      expect(result).toHaveProperty('access_token');
      expect(result).toHaveProperty('user');
      expect(result.user.email).toBe(registerDto.email);
      expect(jwtService.sign).toHaveBeenCalled();
    });

    it('should throw ConflictException if user already exists', async () => {
      userModel.findOne.mockResolvedValue(mockUser);

      await expect(service.register(registerDto)).rejects.toThrow(
        ConflictException,
      );
    });

    it('should create membership if it does not exist', async () => {
      userModel.findOne.mockResolvedValue(null);
      membershipModel.findOne.mockResolvedValue(null);
      membershipModel.create.mockResolvedValue(mockMembership);
      userModel.create.mockResolvedValue(mockUser);

      await service.register(registerDto);

      expect(membershipModel.create).toHaveBeenCalled();
    });
  });

  describe('login', () => {
    it('should login user successfully', async () => {
      const loginDto: LoginDto = {
        email: 'test@example.com',
        password: 'password123',
      };

      // Mock the populate method
      const mockPopulate = jest.fn().mockResolvedValue(mockUserWithMembership);
      userModel.findOne.mockReturnValue({
        populate: mockPopulate,
      });

      // Mock bcrypt.compare to return true for valid password
      (bcrypt.compare as jest.Mock).mockReturnValue(true);

      const result = await service.login(loginDto);

      expect(result).toHaveProperty('access_token');
      expect(result.user).toHaveProperty('email', loginDto.email);
      expect(userModel.findOne).toHaveBeenCalledWith({ email: loginDto.email });
    });

    it('should throw UnauthorizedException if user not found', async () => {
      const loginDto: LoginDto = {
        email: 'nonexistent@example.com',
        password: 'password123',
      };

      const mockPopulate = jest.fn().mockResolvedValue(null);
      userModel.findOne.mockReturnValue({
        populate: mockPopulate,
      });

      await expect(service.login(loginDto)).rejects.toThrow(
        UnauthorizedException,
      );
    });

    it('should throw UnauthorizedException if password is invalid', async () => {
      const loginDto: LoginDto = {
        email: 'test@example.com',
        password: 'wrongpassword',
      };

      const mockPopulate = jest.fn().mockResolvedValue(mockUserWithMembership);
      userModel.findOne.mockReturnValue({
        populate: mockPopulate,
      });

      // Mock bcrypt.compare to return false for invalid password
      (bcrypt.compare as jest.Mock).mockReturnValue(false);

      await expect(service.login(loginDto)).rejects.toThrow(
        UnauthorizedException,
      );
    });

    it('should throw UnauthorizedException if user is inactive', async () => {
      const loginDto: LoginDto = {
        email: 'inactive@example.com',
        password: 'password123',
      };

      const inactiveUser = { ...mockUserWithMembership, isActive: false };
      const mockPopulate = jest.fn().mockResolvedValue(inactiveUser);
      userModel.findOne.mockReturnValue({
        populate: mockPopulate,
      });

      await expect(service.login(loginDto)).rejects.toThrow(
        UnauthorizedException,
      );
    });
  });

  describe('validateUser', () => {
    it('should return user if valid', async () => {
      const mockPopulate = jest.fn().mockResolvedValue(mockUserWithMembership);
      const mockSelect = jest.fn().mockReturnValue({
        populate: mockPopulate,
      });
      userModel.findById.mockReturnValue({
        select: mockSelect,
      });

      const result = await service.validateUser('user123');

      expect(result).toEqual(mockUserWithMembership);
      expect(userModel.findById).toHaveBeenCalledWith('user123');
    });

    it('should return null if user not found', async () => {
      const mockPopulate = jest.fn().mockResolvedValue(null);
      const mockSelect = jest.fn().mockReturnValue({
        populate: mockPopulate,
      });
      userModel.findById.mockReturnValue({
        select: mockSelect,
      });

      const result = await service.validateUser('nonexistent');

      expect(result).toBeNull();
    });
  });
});
