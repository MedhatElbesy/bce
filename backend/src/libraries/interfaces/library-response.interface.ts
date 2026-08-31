import { LibraryScope } from '../schemas/library.schema';

export interface LibraryResponse {
  id: string;
  scope: LibraryScope;
  companyId?: string;
  ownerUserId?: string;
  name: string;
  description?: string;
}
