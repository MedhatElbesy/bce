export interface PersonalDashboardResponse {
  user: { id: string; name: string; email: string };
  projects: { total: number; draft: number; active: number; archived: number };
  requirements: {
    total: number;
    draft: number;
    inProgress: number;
    completed: number;
    archived: number;
  };
  /** Only counted if a Personal Library already exists — viewing a dashboard never creates one (see Module 47 doc). */
  personalLibrary: { exists: boolean; itemCount: number };
}
