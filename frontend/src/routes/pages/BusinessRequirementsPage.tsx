import { useParams } from 'react-router-dom';
import { RequirementsListPage } from '@/features/requirements/pages/RequirementsListPage';
import { NotFoundState } from '@/components/states/StatusStates';

export function BusinessRequirementsPage() {
  const { companyId, businessId, projectId } = useParams<{
    companyId: string;
    businessId: string;
    projectId: string;
  }>();
  if (!companyId || !businessId || !projectId) return <NotFoundState />;

  return (
    <RequirementsListPage
      projectId={projectId}
      backTo={`/w/company/${companyId}/business/${businessId}/projects/${projectId}`}
      detailsPathFor={(requirementId) =>
        `/w/company/${companyId}/business/${businessId}/projects/${projectId}/requirements/${requirementId}`
      }
      builderPathFor={(requirementId) =>
        `/w/company/${companyId}/business/${businessId}/projects/${projectId}/requirements/${requirementId}/builder`
      }
    />
  );
}
