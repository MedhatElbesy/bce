import { useParams } from 'react-router-dom';
import { RequirementsListPage } from '@/features/requirements/pages/RequirementsListPage';
import { NotFoundState } from '@/components/states/StatusStates';

export function PersonalRequirementsPage() {
  const { projectId } = useParams<{ projectId: string }>();
  if (!projectId) return <NotFoundState />;

  return (
    <RequirementsListPage
      projectId={projectId}
      backTo={`/w/personal/projects/${projectId}`}
      detailsPathFor={(requirementId) => `/w/personal/projects/${projectId}/requirements/${requirementId}`}
      builderPathFor={(requirementId) => `/w/personal/projects/${projectId}/requirements/${requirementId}/builder`}
    />
  );
}
