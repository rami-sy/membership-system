import {
  Injectable,
  UnauthorizedException,
  ConflictException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import * as bcrypt from 'bcryptjs';
import { User, UserDocument } from '../schemas/user.schema';
import {
  Membership,
  MembershipDocument,
  MembershipTier,
  MEMBERSHIP_REBATES,
} from '../schemas/membership.schema';
import { RegisterDto, LoginDto, AuthResponseDto } from '../dto/auth.dto';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class AuthService {
  constructor(
    @InjectModel(User.name) private userModel: Model<UserDocument>,
    @InjectModel(Membership.name)
    private membershipModel: Model<MembershipDocument>,
    private jwtService: JwtService,
    private configService: ConfigService,
  ) {}

  async register(registerDto: RegisterDto): Promise<AuthResponseDto> {
    const {
      email,
      password,
      firstName,
      lastName,
      membershipTier = MembershipTier.BRONZE,
    } = registerDto;

    // Check if user already exists
    const existingUser = await this.userModel.findOne({ email });
    if (existingUser) {
      throw new ConflictException('User with this email already exists');
    }

    // Hash password
    const saltRounds = this.configService.get<number>('bcrypt.rounds', 12);
    const hashedPassword = await bcrypt.hash(password, saltRounds);

    // Find or create membership
    let membership = await this.membershipModel.findOne({
      tier: membershipTier,
    });
    if (!membership) {
      membership = await this.membershipModel.create({
        tier: membershipTier,
        rebatePercentage: MEMBERSHIP_REBATES[membershipTier],
        name: membershipTier.charAt(0).toUpperCase() + membershipTier.slice(1),
        description: `${membershipTier.charAt(0).toUpperCase() + membershipTier.slice(1)} membership tier`,
      });
    }

    // Create user
    const user = await this.userModel.create({
      email,
      password: hashedPassword,
      firstName,
      lastName,
      membership: membership._id,
      membershipTier,
    });

    // Generate JWT token
    const payload = {
      sub: (user._id as any).toString(),
      email: user.email,
      membershipTier: user.membershipTier,
    };

    const access_token = this.jwtService.sign(payload);

    return {
      access_token,
      user: {
        id: (user._id as any).toString(),
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        membershipTier: user.membershipTier,
      },
    };
  }

  async login(loginDto: LoginDto): Promise<AuthResponseDto> {
    const { email, password } = loginDto;

    // Find user by email
    const user = await this.userModel.findOne({ email }).populate('membership');
    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    // Check password
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    // Check if user is active
    if (!user.isActive) {
      throw new UnauthorizedException('User account is inactive');
    }

    // Update last login
    user.lastLogin = new Date();
    await user.save();

    // Generate JWT token
    const payload = {
      sub: (user._id as any).toString(),
      email: user.email,
      membershipTier: user.membershipTier,
    };

    const access_token = this.jwtService.sign(payload);

    return {
      access_token,
      user: {
        id: (user._id as any).toString(),
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        membershipTier: user.membershipTier,
      },
    };
  }

  async validateUser(userId: string): Promise<UserDocument | null> {
    return this.userModel
      .findById(userId)
      .select('-password')
      .populate('membership');
  }
}
