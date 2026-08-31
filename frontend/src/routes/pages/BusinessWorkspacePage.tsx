import { useWorkspace } from '@/features/workspace/useWorkspace';
import { LoadingState } from '@/components/states/LoadingState';
import { NotFoundState } from '@/components/states/StatusStates';
import { PlaceholderPage } from './PlaceholderPage';

export function BusinessWorkspacePage() {
  const { current, isLoading } = useWorkspace();
  if (isLoading || current.type === 'unresolved') return <LoadingState />;
  if (current.type !== 'business') return <NotFoundState />;
  return (
    <PlaceholderPage
      title={`${current.businessName} — Dashboard`}
      module="a later frontend module (GET /dashboard/company/:companyId/business/:businessId)"
    />
  );
}
