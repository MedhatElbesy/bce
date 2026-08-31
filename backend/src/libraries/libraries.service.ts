import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import {
  Library,
  LibraryDocument,
  LibraryScope,
} from './schemas/library.schema';
import {
  CompanyMembership,
  CompanyMembershipDocument,
  CompanyMembershipStatus,
} from '../company-memberships/schemas/company-membership.schema';
import { LibraryResponse } from './interfaces/library-response.interface';

const MONGO_DUPLICATE_KEY_ERROR_CODE = 11000;

/**
 * Owns the Library lifecycle (Module 38 §libraries, V4 ADR-012). No
 * explicit "create Library" endpoint exists for Company/Personal scope —
 * V4 states one Library exists per Company/per-User-with-one, but never
 * states a creation trigger (unlike the Default Business's explicit V4
 * ADR-002 rule). A Module 44 judgment call: get-or-create on first access,
 * backstopped by the schema's own unique partial indexes against a
 * concurrent-create race — see the Module 44 doc, "Judgment Calls".
 *
 * System Library is never created here at all: it is "a well-known
 * singleton, enforced at the service/seed level" per Module 38's own
 * comment — an ops/seed concern, not something any authenticated user's
 * request should be able to trigger.
 */
@Injectable()
export class LibrariesService {
  constructor(
    @InjectModel(Library.name)
    private readonly libraryModel: Model<LibraryDocument>,
    @InjectModel(CompanyMembership.name)
    private readonly companyMembershipModel: Model<CompanyMembershipDocument>,
  ) {}

  async getSystemLibrary(): Promise<LibraryResponse> {
    const library = await this.libraryModel
      .findOne({ scope: LibraryScope.SYSTEM })
      .exec();
    if (!library) {
      throw new NotFoundException('System Library has not been seeded yet.');
    }
    return this.toResponse(library);
  }

  async getOrCreatePersonalLibrary(userId: string): Promise<LibraryResponse> {
    const ownerUserId = new Types.ObjectId(userId);
    const existing = await this.libraryModel
      .findOne({ scope: LibraryScope.PERSONAL, ownerUserId })
      .exec();
    if (existing) {
      return this.toResponse(existing);
    }

    try {
      const created = await this.libraryModel.create({
        scope: LibraryScope.PERSONAL,
        ownerUserId,
        name: 'Personal Library',
      });
      return this.toResponse(created);
    } catch (error) {
      if (!this.isDuplicateKey(error)) {
        throw error;
      }
      // Lost a create race — the winner's row is now there.
      const winner = await this.libraryModel
        .findOne({ scope: LibraryScope.PERSONAL, ownerUserId })
        .exec();
      if (!winner) {
        throw error;
      }
      return this.toResponse(winner);
    }
  }

  async getOrCreateCompanyLibrary(companyId: string): Promise<LibraryResponse> {
    const companyObjectId = new Types.ObjectId(companyId);
    const existing = await this.libraryModel
      .findOne({ scope: LibraryScope.COMPANY, companyId: companyObjectId })
      .exec();
    if (existing) {
      return this.toResponse(existing);
    }

    try {
      const created = await this.libraryModel.create({
        scope: LibraryScope.COMPANY,
        companyId: companyObjectId,
        name: 'Company Library',
      });
      return this.toResponse(created);
    } catch (error) {
      if (!this.isDuplicateKey(error)) {
        throw error;
      }
      const winner = await this.libraryModel
        .findOne({ scope: LibraryScope.COMPANY, companyId: companyObjectId })
        .exec();
      if (!winner) {
        throw error;
      }
      return this.toResponse(winner);
    }
  }

  async findOne(libraryId: string): Promise<LibraryResponse> {
    const library = await this.libraryModel.findById(libraryId).exec();
    if (!library) {
      throw new NotFoundException('Library not found.');
    }
    return this.toResponse(library);
  }

  /**
   * The one place the "can this user read this Library" rule is defined —
   * shared by LibraryAccessGuard and (Module 45) RequirementBuilderService,
   * so the rule exists exactly once. `system` → any user; `company` →
   * active CompanyMembership on `library.companyId`, any role; `personal`
   * → `library.ownerUserId === userId`.
   */
  async assertAccessible(
    library: LibraryDocument,
    userId: string,
  ): Promise<void> {
    const userObjectId = new Types.ObjectId(userId);

    if (library.scope === LibraryScope.COMPANY) {
      const isActiveMember = await this.companyMembershipModel
        .exists({
          companyId: library.companyId,
          userId: userObjectId,
          status: CompanyMembershipStatus.ACTIVE,
        })
        .exec();
      if (!isActiveMember) {
        throw new ForbiddenException(
          'You are not an active member of this Company Library’s Company.',
        );
      }
    } else if (library.scope === LibraryScope.PERSONAL) {
      if (!library.ownerUserId || !library.ownerUserId.equals(userObjectId)) {
        throw new ForbiddenException('You do not own this Personal Library.');
      }
    }
    // scope === SYSTEM: any authenticated user passes.
  }

  /**
   * "Get accessible libraries" — System Library (if seeded) + the caller's
   * Personal Library (if it already exists) + a Company Library for every
   * Company the caller has an active CompanyMembership in. Deliberately
   * read-only: listing never lazily creates anything (only the specific
   * `getOrCreate*` calls do), so calling this has no side effects.
   */
  async listAccessible(userId: string): Promise<LibraryResponse[]> {
    const userObjectId = new Types.ObjectId(userId);

    const companyIds = await this.companyMembershipModel
      .find({ userId: userObjectId, status: CompanyMembershipStatus.ACTIVE })
      .select('companyId')
      .exec();

    const libraries = await this.libraryModel
      .find({
        $or: [
          { scope: LibraryScope.SYSTEM },
          { scope: LibraryScope.PERSONAL, ownerUserId: userObjectId },
          {
            scope: LibraryScope.COMPANY,
            companyId: { $in: companyIds.map((m) => m.companyId) },
          },
        ],
      })
      .exec();

    return libraries.map((library) => this.toResponse(library));
  }

  private isDuplicateKey(error: unknown): boolean {
    return (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      (error as { code?: number }).code === MONGO_DUPLICATE_KEY_ERROR_CODE
    );
  }

  private toResponse(library: LibraryDocument): LibraryResponse {
    return {
      id: library._id.toString(),
      scope: library.scope,
      companyId: library.companyId?.toString(),
      ownerUserId: library.ownerUserId?.toString(),
      name: library.name,
      description: library.description,
    };
  }
}
