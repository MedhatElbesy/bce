import { WorkspaceProvider } from '@/features/workspace/WorkspaceProvider';
import { AppShell } from '@/layouts/AppShell';

/** Pathless layout route: adds no URL segment, just composes WorkspaceProvider (needs route params) with the AppShell chrome around every /w/* and /system screen. */
export function WorkspaceShellLayout() {
  return (
    <WorkspaceProvider>
      <AppShell />
    </WorkspaceProvider>
  );
}
