import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import mongoose, { HydratedDocument, Types } from 'mongoose';
import { Company } from '../../companies/schemas/company.schema';
import { User } from '../../users/schemas/user.schema';

export type LibraryDocument = HydratedDocument<Library>;

export enum LibraryScope {
  SYSTEM = 'system',
  COMPANY = 'company',
  PERSONAL = 'personal',
}

/**
 * Top-level scope container for the recursive LibraryItem tree
 * (Module 38 §libraries, V4 ADR-012). One System Library (a well-known
 * singleton, enforced at the service/seed level — MongoDB has no native
 * "exactly one document" constraint), one per Company, one per User with a
 * Personal Library. Company Library is isolated by companyId; Personal
 * Library is isolated by ownerUserId; neither is Business-scoped — V3/V4's
 * Final Domain Model places Company Library as a sibling of Businesses
 * under Company, shared across all of a Company's Businesses.
 */
@Schema({ timestamps: true, collection: 'libraries' })
export class Library {
  @Prop({ type: String, enum: LibraryScope, required: true, immutable: true })
  scope: LibraryScope;

  @Prop({
    type: mongoose.Schema.Types.ObjectId,
    ref: Company.name,
    required: function (this: Library) {
      return this.scope === LibraryScope.COMPANY;
    },
    default: null,
  })
  companyId: Types.ObjectId | null;

  @Prop({
    type: mongoose.Schema.Types.ObjectId,
    ref: User.name,
    required: function (this: Library) {
      return this.scope === LibraryScope.PERSONAL;
    },
    default: null,
  })
  ownerUserId: Types.ObjectId | null;

  @Prop({ required: true, trim: true })
  name: string;

  @Prop({ trim: true })
  description?: string;
}

export const LibrarySchema = SchemaFactory.createForClass(Library);

LibrarySchema.pre('validate', function (next) {
  if (this.scope === LibraryScope.SYSTEM) {
    if (this.companyId || this.ownerUserId) {
      return next(
        new Error('System Library must not have companyId or ownerUserId.'),
      );
    }
  } else if (this.scope === LibraryScope.COMPANY) {
    if (this.ownerUserId) {
      return next(new Error('Company Library must not have ownerUserId.'));
    }
  } else if (this.scope === LibraryScope.PERSONAL) {
    if (this.companyId) {
      return next(new Error('Personal Library must not have companyId.'));
    }
  }
  next();
});

// One Company Library per Company.
LibrarySchema.index(
  { scope: 1, companyId: 1 },
  { unique: true, partialFilterExpression: { scope: LibraryScope.COMPANY } },
);
// One Personal Library per User.
LibrarySchema.index(
  { scope: 1, ownerUserId: 1 },
  { unique: true, partialFilterExpression: { scope: LibraryScope.PERSONAL } },
);
