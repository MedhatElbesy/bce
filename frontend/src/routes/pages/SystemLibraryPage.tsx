import { LoadingState, ForbiddenState, NotFoundState, NetworkErrorState } from '@/components/states';
import { LibraryDetail } from '@/features/libraries/LibraryDetail';
import { useSystemLibrary } from '@/features/libraries/queries';
import { useAuth } from '@/features/auth/useAuth';

export function SystemLibraryPage() {
  const { user } = useAuth();
  const { data: library, isLoading, error } = useSystemLibrary();

  if (!user?.isSystemAdmin) {
    return <ForbiddenState />;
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
    return <NotFoundState />;
  }

  return (
    <LibraryDetail
      library={library}
      isOwner={false}
      canWrite={user?.isSystemAdmin ?? false}
    />
  );
}
