// Mirrors backend/src/libraries/interfaces/library-response.interface.ts

export type LibraryScope = 'System' | 'Personal' | 'Company';

export interface LibraryResponse {
  id: string;
  scope: LibraryScope;
  companyId?: string;
  ownerUserId?: string;
  name: string;
  description?: string;
}
