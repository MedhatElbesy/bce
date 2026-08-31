import { useParams } from 'react-router-dom';
import { LoadingState, EmptyState, ForbiddenState, NotFoundState, NetworkErrorState } from '@/components/states';
import { LibraryDetail } from '@/features/libraries/LibraryDetail';
import { useCompanyLibrary } from '@/features/libraries/queries';

export function CompanyLibraryPage() {
  const { companyId } = useParams<{ companyId: string }>();
  const { data: library, isLoading, error } = useCompanyLibrary(companyId || '');

  if (!companyId) {
    return <NotFoundState />;
  }

  if (isLoading) return <LoadingState />;

  if (error) {
    if ('status' in error && error.status === 404) {
      return <NotFoundState />;
    }
    if ('status' in error && error.status === 403) {
      return <ForbiddenState />;
    }
    return <NetworkErrorState />;
  }

  if (!library) {
    return <EmptyState title="Company Library" description="No library available" />;
  }

  const isOwner = library.scope === 'Company' && library.companyId === companyId;

  return (
    <LibraryDetail
      library={library}
      isOwner={isOwner}
      canWrite={isOwner}
    />
  );
}
