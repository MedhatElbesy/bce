import { useParams } from 'react-router-dom';
import { ProjectDetailsPage } from '@/features/projects/pages/ProjectDetailsPage';
import { NotFoundState } from '@/components/states/StatusStates';

export function PersonalProjectDetailsPage() {
  const { projectId } = useParams<{ projectId: string }>();
  if (!projectId) return <NotFoundState />;
  return (
    <ProjectDetailsPage
      projectId={projectId}
      backTo="/w/personal/projects"
      requirementsPath={`/w/personal/projects/${projectId}/requirements`}
    />
  );
}
