import { useWorkspace } from '@/features/workspace/useWorkspace';
import { LoadingState } from '@/components/states/LoadingState';
import { NotFoundState } from '@/components/states/StatusStates';
import { ProjectsListPage } from '@/features/projects/pages/ProjectsListPage';

export function CompanyProjectsPage() {
  const { current, navigationContext, isLoading } = useWorkspace();
  if (isLoading || current.type === 'unresolved') return <LoadingState />;
  if (current.type !== 'company') return <NotFoundState />;

  // Businesses this caller can actually create a Project into — sourced
  // from GET /dashboard/context (navigation-context.service.ts already
  // filters to company_admin=all / member=own active BusinessMembership),
  // never a separate frontend authorization decision.
  const businesses = navigationContext?.companies.find((c) => c.id === current.companyId)?.businesses ?? [];

  return (
    <ProjectsListPage
      scope={{ kind: 'company', companyId: current.companyId, businesses }}
      projectPath={(projectId) => `/w/company/${current.companyId}/projects/${projectId}`}
    />
  );
}
