import { useParams } from 'react-router-dom';
import { RequirementBuilderPage } from '@/features/requirements/builder/RequirementBuilderPage';
import { NotFoundState } from '@/components/states/StatusStates';

export function PersonalRequirementBuilderPage() {
  const { projectId, requirementId } = useParams<{ projectId: string; requirementId: string }>();
  if (!projectId || !requirementId) return <NotFoundState />;

  return (
    <RequirementBuilderPage
      projectId={projectId}
      requirementId={requirementId}
      backTo={`/w/personal/projects/${projectId}/requirements/${requirementId}`}
    />
  );
}
