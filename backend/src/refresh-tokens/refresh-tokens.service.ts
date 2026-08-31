import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { createHash } from 'crypto';
import { Model, Types } from 'mongoose';
import {
  RefreshToken,
  RefreshTokenDocument,
} from './schemas/refresh-token.schema';

/**
 * Owns RefreshToken persistence (Module 38 §refreshtokens). The raw token
 * string handed to the client is never stored — only its SHA-256 hash
 * (`tokenHash`), matching the schema's existing "never the raw token"
 * comment. SHA-256, not bcrypt: the refresh token is already a
 * high-entropy signed JWT (unlike a human password), and lookup needs a
 * deterministic hash it can query by — bcrypt's per-call random salt makes
 * it unusable for an equality lookup here.
 */
@Injectable()
export class RefreshTokensService {
  constructor(
    @InjectModel(RefreshToken.name)
    private readonly refreshTokenModel: Model<RefreshTokenDocument>,
  ) {}

  private hash(rawToken: string): string {
    return createHash('sha256').update(rawToken).digest('hex');
  }

  issue(
    userId: Types.ObjectId,
    rawToken: string,
    expiresAt: Date,
  ): Promise<RefreshTokenDocument> {
    return this.refreshTokenModel.create({
      userId,
      tokenHash: this.hash(rawToken),
      expiresAt,
    });
  }

  /** Returns the record only if it exists, is unrevoked, and unexpired — null otherwise. */
  async findValid(rawToken: string): Promise<RefreshTokenDocument | null> {
    const record = await this.refreshTokenModel
      .findOne({ tokenHash: this.hash(rawToken) })
      .exec();
    if (
      !record ||
      record.revokedAt ||
      record.expiresAt.getTime() <= Date.now()
    ) {
      return null;
    }
    return record;
  }

  /** Marks the matching record revoked. Returns false if it does not exist or was already revoked. */
  async revoke(rawToken: string): Promise<boolean> {
    const record = await this.refreshTokenModel
      .findOne({ tokenHash: this.hash(rawToken) })
      .exec();
    if (!record || record.revokedAt) {
      return false;
    }
    record.revokedAt = new Date();
    await record.save();
    return true;
  }
}
