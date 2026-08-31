import { useParams } from 'react-router-dom';
import { RequirementDetailsPage } from '@/features/requirements/pages/RequirementDetailsPage';
import { NotFoundState } from '@/components/states/StatusStates';

export function BusinessRequirementDetailsPage() {
  const { companyId, businessId, projectId, requirementId } = useParams<{
    companyId: string;
    businessId: string;
    projectId: string;
    requirementId: string;
  }>();
  if (!companyId || !businessId || !projectId || !requirementId) return <NotFoundState />;

  return (
    <RequirementDetailsPage
      projectId={projectId}
      requirementId={requirementId}
      backTo={`/w/company/${companyId}/business/${businessId}/projects/${projectId}/requirements`}
      builderPath={`/w/company/${companyId}/business/${businessId}/projects/${projectId}/requirements/${requirementId}/builder`}
    />
  );
}
