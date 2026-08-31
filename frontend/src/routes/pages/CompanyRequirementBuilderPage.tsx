import { useParams } from 'react-router-dom';
import { RequirementBuilderPage } from '@/features/requirements/builder/RequirementBuilderPage';
import { NotFoundState } from '@/components/states/StatusStates';

export function CompanyRequirementBuilderPage() {
  const { companyId, projectId, requirementId } = useParams<{
    companyId: string;
    projectId: string;
    requirementId: string;
  }>();
  if (!companyId || !projectId || !requirementId) return <NotFoundState />;

  return (
    <RequirementBuilderPage
      projectId={projectId}
      requirementId={requirementId}
      backTo={`/w/company/${companyId}/projects/${projectId}/requirements/${requirementId}`}
    />
  );
}
