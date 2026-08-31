import { useParams } from 'react-router-dom';
import { RequirementBuilderPage } from '@/features/requirements/builder/RequirementBuilderPage';
import { NotFoundState } from '@/components/states/StatusStates';

export function BusinessRequirementBuilderPage() {
  const { companyId, businessId, projectId, requirementId } = useParams<{
    companyId: string;
    businessId: string;
    projectId: string;
    requirementId: string;
  }>();
  if (!companyId || !businessId || !projectId || !requirementId) return <NotFoundState />;

  return (
    <RequirementBuilderPage
      projectId={projectId}
      requirementId={requirementId}
      backTo={`/w/company/${companyId}/business/${businessId}/projects/${projectId}/requirements/${requirementId}`}
    />
  );
}
