import { useWorkspace } from '@/features/workspace/useWorkspace';
import { LoadingState } from '@/components/states/LoadingState';
import { NotFoundState } from '@/components/states/StatusStates';
import { CompanyDashboardPage } from '@/features/companies/pages/CompanyDashboardPage';

export function CompanyWorkspacePage() {
  const { current, isLoading } = useWorkspace();
  if (isLoading || current.type === 'unresolved') return <LoadingState />;
  if (current.type !== 'company') return <NotFoundState />;
  return <CompanyDashboardPage companyId={current.companyId} canManage={current.role === 'company_admin'} />;
}
