import { LoadingState, EmptyState, ForbiddenState, NotFoundState, NetworkErrorState } from '@/components/states';
import { LibraryDetail } from '@/features/libraries/LibraryDetail';
import { usePersonalLibrary } from '@/features/libraries/queries';

export function PersonalLibraryPage() {
  const { data: library, isLoading, error } = usePersonalLibrary();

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
    return <EmptyState title="Personal Library" description="No library available" />;
  }

  return (
    <LibraryDetail
      library={library}
      isOwner={true}
      canWrite={true}
    />
  );
}
