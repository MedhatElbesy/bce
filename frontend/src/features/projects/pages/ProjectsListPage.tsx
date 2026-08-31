import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LoadingState } from '@/components/states/LoadingState';
import { EmptyState } from '@/components/states/EmptyState';
import { ForbiddenState, NetworkErrorState } from '@/components/states/StatusStates';
import { ApiError } from '@/types/api';
import { useMyProjectsQuery } from '../queries';
import { filterProjectsForScope, type ProjectListScope } from '../scope';
import { ProjectCard } from '../components/ProjectCard';
import { CreateProjectDialog } from '../components/CreateProjectDialog';

/**
 * One list screen reused for all three levels a Project can be scoped to
 * (Personal / Company / Business) — the caller supplies `scope` (from the
 * already-authorized WorkspaceProvider selection, never a raw route param)
 * and `projectPath`, which decides where each card and the post-create
 * redirect navigate to.
 */
export function ProjectsListPage({
  scope,
  projectPath,
}: {
  scope: ProjectListScope;
  projectPath: (projectId: string) => string;
}) {
  const navigate = useNavigate();
  const projectsQuery = useMyProjectsQuery();
  const [createOpen, setCreateOpen] = useState(false);

  const projects = useMemo(
    () => (projectsQuery.data ? filterProjectsForScope(projectsQuery.data, scope) : []),
    [projectsQuery.data, scope],
  );

  if (projectsQuery.isLoading) return <LoadingState rows={4} />;

  if (projectsQuery.error) {
    const err = projectsQuery.error;
    if (err instanceof ApiError && err.isForbidden) return <ForbiddenState />;
    return <NetworkErrorState onRetry={() => void projectsQuery.refetch()} />;
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-semibold">Projects</h1>
        <Button size="sm" onClick={() => setCreateOpen(true)}>
          <Plus className="mr-1 h-4 w-4" />
          Create project
        </Button>
      </div>

      {projects.length === 0 ? (
        <EmptyState
          title="No projects yet"
          description="Create your first project to start building your requirements."
          action={
            <Button size="sm" onClick={() => setCreateOpen(true)}>
              <Plus className="mr-1 h-4 w-4" />
              Create project
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {projects.map((project) => (
            <ProjectCard key={project.id} project={project} to={projectPath(project.id)} />
          ))}
        </div>
      )}

      <CreateProjectDialog
        scope={scope}
        open={createOpen}
        onOpenChange={setCreateOpen}
        onCreated={(created) => navigate(projectPath(created.id))}
      />
    </div>
  );
}
