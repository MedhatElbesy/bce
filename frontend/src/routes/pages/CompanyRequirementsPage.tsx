import { useParams } from 'react-router-dom';
import { RequirementsListPage } from '@/features/requirements/pages/RequirementsListPage';
import { NotFoundState } from '@/components/states/StatusStates';

export function CompanyRequirementsPage() {
  const { companyId, projectId } = useParams<{ companyId: string; projectId: string }>();
  if (!companyId || !projectId) return <NotFoundState />;

  return (
    <RequirementsListPage
      projectId={projectId}
      backTo={`/w/company/${companyId}/projects/${projectId}`}
      detailsPathFor={(requirementId) =>
        `/w/company/${companyId}/projects/${projectId}/requirements/${requirementId}`
      }
      builderPathFor={(requirementId) =>
        `/w/company/${companyId}/projects/${projectId}/requirements/${requirementId}/builder`
      }
    />
  );
}
