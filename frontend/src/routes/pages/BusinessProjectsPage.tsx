import { useWorkspace } from '@/features/workspace/useWorkspace';
import { LoadingState } from '@/components/states/LoadingState';
import { NotFoundState } from '@/components/states/StatusStates';
import { ProjectsListPage } from '@/features/projects/pages/ProjectsListPage';

export function BusinessProjectsPage() {
  const { current, isLoading } = useWorkspace();
  if (isLoading || current.type === 'unresolved') return <LoadingState />;
  if (current.type !== 'business') return <NotFoundState />;

  return (
    <ProjectsListPage
      scope={{ kind: 'business', companyId: current.companyId, businessId: current.businessId }}
      projectPath={(projectId) =>
        `/w/company/${current.companyId}/business/${current.businessId}/projects/${projectId}`
      }
    />
  );
}
