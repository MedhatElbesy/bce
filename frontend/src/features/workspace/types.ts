export type WorkspaceSelection =
  | { type: 'personal' }
  | { type: 'company'; companyId: string; companyName: string; role: string }
  | {
      type: 'business';
      companyId: string;
      companyName: string;
      role: string;
      businessId: string;
      businessName: string;
    }
  /** URL names a company/business the nav context doesn't (yet) confirm — e.g. still loading, or genuinely inaccessible. Distinct from a 403/404 thrown by an actual resource call. */
  | { type: 'unresolved' };
