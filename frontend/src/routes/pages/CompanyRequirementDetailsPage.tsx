import { useParams } from 'react-router-dom';
import { RequirementDetailsPage } from '@/features/requirements/pages/RequirementDetailsPage';
import { NotFoundState } from '@/components/states/StatusStates';

export function CompanyRequirementDetailsPage() {
  const { companyId, projectId, requirementId } = useParams<{
    companyId: string;
    projectId: string;
    requirementId: string;
  }>();
  if (!companyId || !projectId || !requirementId) return <NotFoundState />;

  return (
    <RequirementDetailsPage
      projectId={projectId}
      requirementId={requirementId}
      backTo={`/w/company/${companyId}/projects/${projectId}/requirements`}
      builderPath={`/w/company/${companyId}/projects/${projectId}/requirements/${requirementId}/builder`}
    />
  );
}
