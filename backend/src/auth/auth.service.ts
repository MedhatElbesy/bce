import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { Types } from 'mongoose';
import { UsersService } from '../users/users.service';
import { UserDocument } from '../users/schemas/user.schema';
import { RefreshTokensService } from '../refresh-tokens/refresh-tokens.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { RefreshTokenDto } from './dto/refresh-token.dto';
import { JwtPayload } from './interfaces/jwt-payload.interface';
import { AuthResponse, AuthTokens } from './interfaces/auth-response.interface';
import { PublicUser } from '../users/interfaces/public-user.interface';

const BCRYPT_SALT_ROUNDS = 10;

/**
 * The one message returned for both "no such user" and "wrong password" on
 * login — distinguishing them would let a caller enumerate registered
 * emails.
 */
const INVALID_CREDENTIALS_MESSAGE = 'Invalid email or password.';

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly refreshTokensService: RefreshTokensService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  async register(dto: RegisterDto): Promise<AuthResponse> {
    const existing = await this.usersService.findByEmail(dto.email);
    if (existing) {
      throw new ConflictException('Email is already registered.');
    }

    const passwordHash = await bcrypt.hash(dto.password, BCRYPT_SALT_ROUNDS);
    const user = await this.usersService.create({
      name: dto.name,
      email: dto.email,
      passwordHash,
    });

    const tokens = await this.issueTokens(user);
    return { ...tokens, user: this.usersService.toPublic(user) };
  }

  async login(dto: LoginDto): Promise<AuthResponse> {
    const user = await this.usersService.findByEmail(dto.email);
    if (!user) {
      throw new UnauthorizedException(INVALID_CREDENTIALS_MESSAGE);
    }

    const passwordValid = await bcrypt.compare(dto.password, user.passwordHash);
    if (!passwordValid) {
      throw new UnauthorizedException(INVALID_CREDENTIALS_MESSAGE);
    }

    const tokens = await this.issueTokens(user);
    return { ...tokens, user: this.usersService.toPublic(user) };
  }

  /** No rotation (V4 ADR-026 defers it) — same refresh token remains valid, only a new access token is minted. */
  async refresh(dto: RefreshTokenDto): Promise<{ accessToken: string }> {
    let payload: JwtPayload;
    try {
      payload = await this.jwtService.verifyAsync<JwtPayload>(
        dto.refreshToken,
        {
          secret: this.configService.getOrThrow<string>('JWT_REFRESH_SECRET'),
        },
      );
    } catch {
      throw new UnauthorizedException('Invalid or expired refresh token.');
    }

    if (payload.tokenType !== 'refresh') {
      throw new UnauthorizedException('Invalid refresh token.');
    }

    const record = await this.refreshTokensService.findValid(dto.refreshToken);
    if (!record) {
      throw new UnauthorizedException(
        'Refresh token has been revoked or is unknown.',
      );
    }

    const user = await this.usersService.findById(payload.sub);
    if (!user) {
      throw new UnauthorizedException('User no longer exists.');
    }

    const accessToken = await this.signAccessToken(payload.sub);
    return { accessToken };
  }

  async logout(dto: RefreshTokenDto): Promise<{ message: string }> {
    const revoked = await this.refreshTokensService.revoke(dto.refreshToken);
    if (!revoked) {
      throw new UnauthorizedException(
        'Invalid or already-revoked refresh token.',
      );
    }
    return { message: 'Logged out.' };
  }

  async getMe(userId: string): Promise<PublicUser> {
    const user = await this.usersService.findById(userId);
    if (!user) {
      throw new UnauthorizedException('User no longer exists.');
    }
    return this.usersService.toPublic(user);
  }

  private async issueTokens(user: UserDocument): Promise<AuthTokens> {
    const userId = user._id.toString();
    const [accessToken, refreshToken] = await Promise.all([
      this.signAccessToken(userId),
      this.issueRefreshToken(userId),
    ]);
    return { accessToken, refreshToken };
  }

  private signAccessToken(userId: string): Promise<string> {
    const payload: JwtPayload = { sub: userId, tokenType: 'access' };
    return this.jwtService.signAsync(payload, {
      secret: this.configService.getOrThrow<string>('JWT_ACCESS_SECRET'),
      expiresIn: this.configService.get<string>('JWT_ACCESS_EXPIRES_IN', '15m'),
    });
  }

  private async issueRefreshToken(userId: string): Promise<string> {
    const payload: JwtPayload = { sub: userId, tokenType: 'refresh' };
    const token = await this.jwtService.signAsync(payload, {
      secret: this.configService.getOrThrow<string>('JWT_REFRESH_SECRET'),
      expiresIn: this.configService.get<string>(
        'JWT_REFRESH_EXPIRES_IN',
        '30d',
      ),
    });

    const decoded = this.jwtService.decode(token);
    const expiresAt = new Date(decoded.exp * 1000);
    await this.refreshTokensService.issue(
      new Types.ObjectId(userId),
      token,
      expiresAt,
    );
    return token;
  }
}
