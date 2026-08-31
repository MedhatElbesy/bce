import { createHash } from 'crypto';
import { Test } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import { RefreshTokensService } from './refresh-tokens.service';
import { RefreshToken } from './schemas/refresh-token.schema';

function sha256(value: string): string {
  return createHash('sha256').update(value).digest('hex');
}

describe('RefreshTokensService', () => {
  let service: RefreshTokensService;
  const modelMock = {
    create: jest.fn(),
    findOne: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        RefreshTokensService,
        { provide: getModelToken(RefreshToken.name), useValue: modelMock },
      ],
    }).compile();
    service = moduleRef.get(RefreshTokensService);
  });

  it('stores the SHA-256 hash of the token, never the raw token', async () => {
    modelMock.create.mockResolvedValue({});
    const userId = new Types.ObjectId();
    const rawToken = 'raw-refresh-token';
    const expiresAt = new Date();

    await service.issue(userId, rawToken, expiresAt);

    expect(modelMock.create).toHaveBeenCalledWith({
      userId,
      tokenHash: sha256(rawToken),
      expiresAt,
    });
  });

  it('findValid returns null for an unknown token', async () => {
    modelMock.findOne.mockReturnValue({
      exec: jest.fn().mockResolvedValue(null),
    });
    await expect(service.findValid('unknown')).resolves.toBeNull();
  });

  it('findValid returns null for a revoked token', async () => {
    modelMock.findOne.mockReturnValue({
      exec: jest.fn().mockResolvedValue({
        revokedAt: new Date(),
        expiresAt: new Date(Date.now() + 100000),
      }),
    });
    await expect(service.findValid('revoked')).resolves.toBeNull();
  });

  it('findValid returns null for an expired token', async () => {
    modelMock.findOne.mockReturnValue({
      exec: jest.fn().mockResolvedValue({
        revokedAt: null,
        expiresAt: new Date(Date.now() - 1000),
      }),
    });
    await expect(service.findValid('expired')).resolves.toBeNull();
  });

  it('findValid returns the record for a live, unrevoked token', async () => {
    const record = {
      revokedAt: null,
      expiresAt: new Date(Date.now() + 100000),
    };
    modelMock.findOne.mockReturnValue({
      exec: jest.fn().mockResolvedValue(record),
    });
    await expect(service.findValid('valid')).resolves.toBe(record);
  });

  it('revoke sets revokedAt and returns true for a live token', async () => {
    const record = {
      revokedAt: null,
      save: jest.fn().mockResolvedValue(undefined),
    };
    modelMock.findOne.mockReturnValue({
      exec: jest.fn().mockResolvedValue(record),
    });

    const result = await service.revoke('valid');

    expect(result).toBe(true);
    expect(record.revokedAt).toBeInstanceOf(Date);
    expect(record.save).toHaveBeenCalled();
  });

  it('revoke returns false for an already-revoked token', async () => {
    modelMock.findOne.mockReturnValue({
      exec: jest.fn().mockResolvedValue({ revokedAt: new Date() }),
    });
    await expect(service.revoke('already-revoked')).resolves.toBe(false);
  });

  it('revoke returns false for an unknown token', async () => {
    modelMock.findOne.mockReturnValue({
      exec: jest.fn().mockResolvedValue(null),
    });
    await expect(service.revoke('unknown')).resolves.toBe(false);
  });
});
