import { useWorkspace } from '@/features/workspace/useWorkspace';
import { LoadingState } from '@/components/states/LoadingState';
import { NotFoundState } from '@/components/states/StatusStates';
import { MembersPage } from '@/features/companies/pages/MembersPage';

export function CompanyMembersPage() {
  const { current, isLoading } = useWorkspace();
  if (isLoading || current.type === 'unresolved') return <LoadingState />;
  if (current.type !== 'company') return <NotFoundState />;
  return <MembersPage companyId={current.companyId} canManage={current.role === 'company_admin'} />;
}
