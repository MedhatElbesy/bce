import { AuthenticatedRequest } from '../../auth/interfaces/authenticated-request.interface';
import { LibraryScope } from '../schemas/library.schema';

/**
 * Populated by LibraryAccessGuard once it has resolved the caller's read
 * access to the `:libraryId` route param. `companyId`/`ownerUserId` are
 * read from the Library document itself — the guard never trusts anything
 * client-supplied beyond the id in the route.
 */
export interface LibraryScopedRequest extends AuthenticatedRequest {
  library: {
    id: string;
    scope: LibraryScope;
    companyId?: string;
    ownerUserId?: string;
  };
}
