import { useParams } from 'react-router-dom';
import { useWorkspace } from '@/features/workspace/useWorkspace';
import { LoadingState } from '@/components/states/LoadingState';
import { NotFoundState } from '@/components/states/StatusStates';
import { ProjectDetailsPage } from '@/features/projects/pages/ProjectDetailsPage';

export function CompanyProjectDetailsPage() {
  const { projectId } = useParams<{ projectId: string }>();
  const { current, isLoading } = useWorkspace();
  if (isLoading || current.type === 'unresolved') return <LoadingState />;
  if (current.type !== 'company' || !projectId) return <NotFoundState />;

  return (
    <ProjectDetailsPage
      projectId={projectId}
      backTo={`/w/company/${current.companyId}/projects`}
      requirementsPath={`/w/company/${current.companyId}/projects/${projectId}/requirements`}
    />
  );
}
