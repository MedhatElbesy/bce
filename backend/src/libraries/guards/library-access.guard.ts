import {
  BadRequestException,
  CanActivate,
  ExecutionContext,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Library, LibraryDocument } from '../schemas/library.schema';
import { LibrariesService } from '../libraries.service';
import { LibraryScopedRequest } from '../interfaces/library-scoped-request.interface';

/**
 * READ-access boundary for every `/libraries/:libraryId/*` route. The
 * Library IS the authoritative scope boundary (per this task's own
 * instruction) — `companyId`/`ownerUserId` are read only from the Library
 * document, never from the client. The actual scope-by-scope rule (system:
 * any user; company: active CompanyMembership, any role; personal: direct
 * ownership) lives in `LibrariesService.assertAccessible()` (Module 45
 * factored it out of this guard so `RequirementBuilderService` could reuse
 * the identical check without duplicating it) — this guard's own job is
 * just resolving the Library and delegating.
 *
 * This guard only establishes READ access. It intentionally does NOT
 * distinguish read routes from write routes — System Library has no
 * write-authority mechanism anywhere in this codebase (no System Admin
 * role/field exists in Modules 38–43), so LibraryItemsService itself
 * rejects any mutation where the owning Library's scope is `system`,
 * rather than this guard trying to encode that split. See the Module 44
 * doc, "Judgment Calls".
 */
@Injectable()
export class LibraryAccessGuard implements CanActivate {
  constructor(
    @InjectModel(Library.name)
    private readonly libraryModel: Model<LibraryDocument>,
    private readonly librariesService: LibrariesService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<LibraryScopedRequest>();
    const libraryId = request.params.libraryId;

    if (
      !libraryId ||
      typeof libraryId !== 'string' ||
      !Types.ObjectId.isValid(libraryId)
    ) {
      throw new BadRequestException('Invalid library id.');
    }

    const library = await this.libraryModel.findById(libraryId).exec();
    if (!library) {
      throw new NotFoundException('Library not found.');
    }

    await this.librariesService.assertAccessible(library, request.user.sub);

    request.library = {
      id: library._id.toString(),
      scope: library.scope,
      companyId: library.companyId?.toString(),
      ownerUserId: library.ownerUserId?.toString(),
    };
    return true;
  }
}
