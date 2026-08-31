import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import mongoose, { HydratedDocument, Types } from 'mongoose';
import { User } from '../../users/schemas/user.schema';

export type RefreshTokenDocument = HydratedDocument<RefreshToken>;

/**
 * Revocable refresh tokens (Module 38 §refreshtokens, V4 ADR-020/ADR-021/
 * ADR-026). Stores only what's needed to validate and revoke a token —
 * `tokenHash` (never the raw token, matching the corpus's password-hashing
 * discipline), expiry, revocation. Deliberately carries no role, company,
 * business, or permission data: JWT authorization state is always resolved
 * server-side per request (V4 ADR-021), never cached here or embedded in
 * the token itself. Rotation strategy is explicitly deferred by V4
 * ADR-026 — this shape supports adding it later (a new row per issuance,
 * old one revoked) without a schema change, but does not implement it.
 */
@Schema({
  timestamps: { createdAt: true, updatedAt: false },
  collection: 'refreshtokens',
})
export class RefreshToken {
  @Prop({
    type: mongoose.Schema.Types.ObjectId,
    ref: User.name,
    required: true,
  })
  userId: Types.ObjectId;

  @Prop({ required: true, unique: true })
  tokenHash: string;

  @Prop({ required: true })
  expiresAt: Date;

  @Prop()
  revokedAt?: Date;
}

export const RefreshTokenSchema = SchemaFactory.createForClass(RefreshToken);

// "all of this user's active sessions" — lookup on login/logout-all.
RefreshTokenSchema.index({ userId: 1 });
// Standard MongoDB TTL cleanup: auto-purge documents once expiresAt passes.
// A well-established pattern for token collections, not an architecture
// decision — see Module 38 design doc.
RefreshTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
