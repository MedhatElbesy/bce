import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type UserDocument = HydratedDocument<User>;

export enum UserStatus {
  ACTIVE = 'active',
  SUSPENDED = 'suspended',
}

/**
 * Platform-wide identity (Module 38 §users). Deliberately carries no
 * company role or companyId — per V4 ADR-001, Company-level role lives on
 * CompanyMembership, not on User, so one User can belong to many Companies.
 */
@Schema({ timestamps: true, collection: 'users' })
export class User {
  @Prop({ required: true, trim: true })
  name: string;

  @Prop({ required: true, unique: true, lowercase: true, trim: true })
  email: string;

  @Prop({ required: true })
  passwordHash: string;

  @Prop({ default: false })
  emailVerified: boolean;

  @Prop()
  avatar?: string;

  @Prop({
    type: String,
    enum: UserStatus,
    default: UserStatus.ACTIVE,
    required: true,
  })
  status: UserStatus;

  /**
   * Platform-level System Administrator flag (Module 49). Deliberately
   * separate from every Company/Business role: unrelated to
   * CompanyMembership/BusinessMembership, never inferred from either, and
   * never in the JWT payload (V4 ADR-021: `{sub, tokenType}` only) — every
   * check re-reads this field from the database. No API sets it — see
   * Module_49_System_Administrator_Identification_and_Authorization.md,
   * "Bootstrap / Assignment Boundary": assignment is an ops/deployment-time
   * action, not an exposed endpoint.
   */
  @Prop({ default: false, required: true })
  isSystemAdmin: boolean;

  /**
   * Points awarded when contributions are approved (Module 70).
   * NOT consumed when using Library items or Requirements.
   * Used only for Contribution System MVP.
   */
  @Prop({ default: 0, required: true, min: 0 })
  points: number;
}

export const UserSchema = SchemaFactory.createForClass(User);
