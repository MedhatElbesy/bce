import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { Types } from 'mongoose';
import { AuthService } from './auth.service';
import { UsersService } from '../users/users.service';
import { RefreshTokensService } from '../refresh-tokens/refresh-tokens.service';
import { UserStatus } from '../users/schemas/user.schema';

type UsersServiceMock = {
  findByEmail: jest.Mock;
  findById: jest.Mock;
  create: jest.Mock;
  toPublic: jest.Mock;
};
type RefreshTokensServiceMock = {
  issue: jest.Mock;
  findValid: jest.Mock;
  revoke: jest.Mock;
};
type JwtServiceMock = {
  signAsync: jest.Mock;
  verifyAsync: jest.Mock;
  decode: jest.Mock;
};
type ConfigServiceMock = { getOrThrow: jest.Mock; get: jest.Mock };

describe('AuthService', () => {
  let service: AuthService;
  let usersService: UsersServiceMock;
  let refreshTokensService: RefreshTokensServiceMock;
  let jwtService: JwtServiceMock;
  let configService: ConfigServiceMock;

  const fakeUser = {
    _id: new Types.ObjectId(),
    name: 'Ada Lovelace',
    email: 'ada@example.com',
    passwordHash: '',
    emailVerified: false,
    status: UserStatus.ACTIVE,
  };

  beforeEach(async () => {
    fakeUser.passwordHash = await bcrypt.hash('correct-password', 4);

    usersService = {
      findByEmail: jest.fn(),
      findById: jest.fn(),
      create: jest.fn(),
      toPublic: jest.fn().mockReturnValue({
        id: fakeUser._id.toString(),
        name: fakeUser.name,
        email: fakeUser.email,
        emailVerified: fakeUser.emailVerified,
        status: fakeUser.status,
      }),
    };
    refreshTokensService = {
      issue: jest.fn().mockResolvedValue(undefined),
      findValid: jest.fn(),
      revoke: jest.fn(),
    };
    jwtService = {
      signAsync: jest.fn().mockResolvedValue('signed.jwt.token'),
      verifyAsync: jest.fn(),
      decode: jest
        .fn()
        .mockReturnValue({ exp: Math.floor(Date.now() / 1000) + 3600 }),
    };
    configService = {
      getOrThrow: jest.fn((key: string) => `${key}-secret`),
      get: jest.fn((_key: string, fallback: string) => fallback),
    };

    service = new AuthService(
      usersService as unknown as UsersService,
      refreshTokensService as unknown as RefreshTokensService,
      jwtService as unknown as JwtService,
      configService as unknown as ConfigService,
    );
  });

  describe('register', () => {
    it('rejects a duplicate email', async () => {
      usersService.findByEmail.mockResolvedValue(fakeUser);

      await expect(
        service.register({
          name: 'Ada',
          email: 'ada@example.com',
          password: 'password123',
        }),
      ).rejects.toBeInstanceOf(ConflictException);
      expect(usersService.create).not.toHaveBeenCalled();
    });

    it('hashes the password before creating the user, and issues an {sub, tokenType} JWT payload only', async () => {
      usersService.findByEmail.mockResolvedValue(null);
      usersService.create.mockResolvedValue(fakeUser);

      const result = await service.register({
        name: 'Ada',
        email: 'ada@example.com',
        password: 'plaintext-password',
      });

      const createArgs = usersService.create.mock.calls[0][0];
      expect(createArgs.passwordHash).not.toBe('plaintext-password');
      expect(
        await bcrypt.compare('plaintext-password', createArgs.passwordHash),
      ).toBe(true);

      for (const call of jwtService.signAsync.mock.calls) {
        const payload = call[0] as Record<string, unknown>;
        expect(Object.keys(payload).sort()).toEqual(['sub', 'tokenType']);
      }
      expect(result.accessToken).toBe('signed.jwt.token');
      expect(result.refreshToken).toBe('signed.jwt.token');
      expect(result.user).toEqual(usersService.toPublic(fakeUser as never));
    });
  });

  describe('login', () => {
    it('rejects an unknown email with a generic message', async () => {
      usersService.findByEmail.mockResolvedValue(null);
      await expect(
        service.login({ email: 'nobody@example.com', password: 'whatever' }),
      ).rejects.toThrow('Invalid email or password.');
    });

    it('rejects an incorrect password with the same generic message', async () => {
      usersService.findByEmail.mockResolvedValue(fakeUser);
      await expect(
        service.login({ email: fakeUser.email, password: 'wrong-password' }),
      ).rejects.toBeInstanceOf(UnauthorizedException);
    });

    it('issues tokens on a correct password', async () => {
      usersService.findByEmail.mockResolvedValue(fakeUser);
      const result = await service.login({
        email: fakeUser.email,
        password: 'correct-password',
      });
      expect(result.accessToken).toBe('signed.jwt.token');
      expect(refreshTokensService.issue).toHaveBeenCalled();
    });
  });

  describe('refresh', () => {
    it('rejects a token that fails signature/expiry verification', async () => {
      jwtService.verifyAsync.mockRejectedValue(new Error('expired'));
      await expect(
        service.refresh({ refreshToken: 'bad' }),
      ).rejects.toBeInstanceOf(UnauthorizedException);
    });

    it('rejects a token whose tokenType is not "refresh"', async () => {
      jwtService.verifyAsync.mockResolvedValue({
        sub: 'user-id',
        tokenType: 'access',
      });
      await expect(
        service.refresh({ refreshToken: 'access-token' }),
      ).rejects.toBeInstanceOf(UnauthorizedException);
    });

    it('rejects a revoked/unknown token even if the JWT itself still verifies', async () => {
      jwtService.verifyAsync.mockResolvedValue({
        sub: 'user-id',
        tokenType: 'refresh',
      });
      refreshTokensService.findValid.mockResolvedValue(null);
      await expect(
        service.refresh({ refreshToken: 'revoked' }),
      ).rejects.toBeInstanceOf(UnauthorizedException);
    });

    it('issues a new access token for a valid refresh token', async () => {
      jwtService.verifyAsync.mockResolvedValue({
        sub: fakeUser._id.toString(),
        tokenType: 'refresh',
      });
      refreshTokensService.findValid.mockResolvedValue({});
      usersService.findById.mockResolvedValue(fakeUser);

      const result = await service.refresh({ refreshToken: 'valid' });
      expect(result).toEqual({ accessToken: 'signed.jwt.token' });
    });
  });

  describe('logout', () => {
    it('revokes a valid refresh token', async () => {
      refreshTokensService.revoke.mockResolvedValue(true);
      await expect(service.logout({ refreshToken: 'valid' })).resolves.toEqual({
        message: 'Logged out.',
      });
    });

    it('rejects an invalid/already-revoked refresh token', async () => {
      refreshTokensService.revoke.mockResolvedValue(false);
      await expect(
        service.logout({ refreshToken: 'invalid' }),
      ).rejects.toBeInstanceOf(UnauthorizedException);
    });
  });

  describe('getMe', () => {
    it('never exposes passwordHash', async () => {
      usersService.findById.mockResolvedValue(fakeUser);
      const result = await service.getMe(fakeUser._id.toString());
      expect(result).not.toHaveProperty('passwordHash');
    });

    it('rejects when the user no longer exists', async () => {
      usersService.findById.mockResolvedValue(null);
      await expect(service.getMe('gone')).rejects.toBeInstanceOf(
        UnauthorizedException,
      );
    });
  });
});
