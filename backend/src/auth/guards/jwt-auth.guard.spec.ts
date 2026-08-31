import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { JwtAuthGuard } from './jwt-auth.guard';

function contextWithHeader(authorization?: string): ExecutionContext {
  const request = { headers: { authorization } };
  return {
    switchToHttp: () => ({ getRequest: () => request }),
  } as unknown as ExecutionContext;
}

type JwtServiceMock = { verifyAsync: jest.Mock };
type ConfigServiceMock = { getOrThrow: jest.Mock };

describe('JwtAuthGuard', () => {
  let jwtService: JwtServiceMock;
  let configService: ConfigServiceMock;
  let guard: JwtAuthGuard;

  beforeEach(() => {
    jwtService = { verifyAsync: jest.fn() };
    configService = { getOrThrow: jest.fn().mockReturnValue('access-secret') };
    guard = new JwtAuthGuard(
      jwtService as unknown as JwtService,
      configService as unknown as ConfigService,
    );
  });

  it('rejects a request with no Authorization header', async () => {
    await expect(
      guard.canActivate(contextWithHeader(undefined)),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('rejects a non-Bearer Authorization header', async () => {
    await expect(
      guard.canActivate(contextWithHeader('Basic abc123')),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('rejects a token that fails verification', async () => {
    jwtService.verifyAsync.mockRejectedValue(new Error('invalid signature'));
    await expect(
      guard.canActivate(contextWithHeader('Bearer bad-token')),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('rejects a verified token whose tokenType is not "access"', async () => {
    jwtService.verifyAsync.mockResolvedValue({
      sub: 'user-id',
      tokenType: 'refresh',
    });
    await expect(
      guard.canActivate(contextWithHeader('Bearer refresh-token')),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('accepts a valid access token and attaches only { sub } as request.user', async () => {
    jwtService.verifyAsync.mockResolvedValue({
      sub: 'user-id',
      tokenType: 'access',
    });
    const context = contextWithHeader('Bearer good-token');

    const result = await guard.canActivate(context);

    expect(result).toBe(true);
    const request = context.switchToHttp().getRequest<{ user: unknown }>();
    expect(request.user).toEqual({ sub: 'user-id' });
  });
});
