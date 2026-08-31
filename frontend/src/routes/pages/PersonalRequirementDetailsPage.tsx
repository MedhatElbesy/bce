import { useParams } from 'react-router-dom';
import { RequirementDetailsPage } from '@/features/requirements/pages/RequirementDetailsPage';
import { NotFoundState } from '@/components/states/StatusStates';

export function PersonalRequirementDetailsPage() {
  const { projectId, requirementId } = useParams<{ projectId: string; requirementId: string }>();
  if (!projectId || !requirementId) return <NotFoundState />;

  return (
    <RequirementDetailsPage
      projectId={projectId}
      requirementId={requirementId}
      backTo={`/w/personal/projects/${projectId}/requirements`}
      builderPath={`/w/personal/projects/${projectId}/requirements/${requirementId}/builder`}
    />
  );
}
