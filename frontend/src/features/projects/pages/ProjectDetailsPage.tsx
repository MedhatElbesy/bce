import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Pencil, ListChecks } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { LoadingState } from '@/components/states/LoadingState';
import { ForbiddenState, NotFoundState, NetworkErrorState } from '@/components/states/StatusStates';
import { toast } from '@/components/ui/use-toast';
import { ApiError } from '@/types/api';
import type { ProjectResponse } from '@/types/projects';
import { useProjectQuery, useArchiveProjectMutation } from '../queries';
import { EditProjectDialog } from '../components/EditProjectDialog';
import { ConfirmDialog } from '@/features/companies/components/ConfirmDialog';

const statusVariant: Record<ProjectResponse['status'], 'default' | 'secondary' | 'outline'> = {
  draft: 'outline',
  active: 'default',
  archived: 'secondary',
};

// Only fields the backend response actually carries are rendered — the
// Project Brief is fully optional on the schema (types/projects.ts), so an
// absent field is skipped rather than shown blank (this module's Phase 8:
// don't fabricate/pad fields the backend didn't return).
const briefFields: { key: keyof ProjectResponse; label: string }[] = [
  { key: 'businessProblem', label: 'Business Problem' },
  { key: 'objective', label: 'Objective' },
  { key: 'targetUsers', label: 'Target Users' },
  { key: 'businessContext', label: 'Business Context' },
  { key: 'highLevelScope', label: 'High-Level Scope' },
  { key: 'outOfScope', label: 'Out of Scope' },
  { key: 'domain', label: 'Domain' },
  { key: 'additionalNotes', label: 'Additional Notes' },
];

export function ProjectDetailsPage({
  projectId,
  backTo,
  requirementsPath,
}: {
  projectId: string;
  backTo: string;
  requirementsPath: string;
}) {
  const projectQuery = useProjectQuery(projectId);
  const archiveProject = useArchiveProjectMutation(projectId);
  const [editOpen, setEditOpen] = useState(false);
  const [archiveOpen, setArchiveOpen] = useState(false);

  if (projectQuery.isLoading) return <LoadingState rows={5} />;

  if (projectQuery.error) {
    const err = projectQuery.error;
    if (err instanceof ApiError && err.isForbidden) return <ForbiddenState />;
    if (err instanceof ApiError && err.isNotFound) return <NotFoundState />;
    return <NetworkErrorState onRetry={() => void projectQuery.refetch()} />;
  }

  const project = projectQuery.data;
  if (!project) return <NotFoundState />;

  const presentBriefFields = briefFields.filter(({ key }) => Boolean(project[key]));

  return (
    <div className="flex flex-col gap-6">
      <Button asChild variant="ghost" size="sm" className="w-fit">
        <Link to={backTo}>
          <ArrowLeft className="mr-1 h-4 w-4" />
          Back to projects
        </Link>
      </Button>

      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-2">
          <h1 className="text-lg font-semibold">{project.name}</h1>
          <Badge variant={statusVariant[project.status]}>{project.status}</Badge>
        </div>
        <div className="flex shrink-0 gap-2">
          <Button variant="outline" size="sm" onClick={() => setEditOpen(true)}>
            <Pencil className="mr-1 h-4 w-4" />
            Edit
          </Button>
          {project.status !== 'archived' ? (
            <Button variant="destructive" size="sm" onClick={() => setArchiveOpen(true)}>
              Archive
            </Button>
          ) : null}
        </div>
      </div>

      <Separator />

      <div>
        <h2 className="mb-2 text-sm font-medium">Requirements</h2>
        <Button asChild variant="outline" size="sm">
          <Link to={requirementsPath}>
            <ListChecks className="mr-1 h-4 w-4" />
            Open Requirements
          </Link>
        </Button>
      </div>

      {presentBriefFields.length > 0 ? (
        <>
          <Separator />
          <div className="flex flex-col gap-4">
            <h2 className="text-sm font-medium">Project brief</h2>
            {presentBriefFields.map(({ key, label }) => (
              <div key={key}>
                <p className="text-xs font-medium text-[var(--color-muted-foreground)]">{label}</p>
                <p className="whitespace-pre-wrap text-sm">{project[key] as string}</p>
              </div>
            ))}
          </div>
        </>
      ) : null}

      <EditProjectDialog project={project} open={editOpen} onOpenChange={setEditOpen} />

      <ConfirmDialog
        open={archiveOpen}
        onOpenChange={setArchiveOpen}
        title="Archive project"
        description="This project will be marked archived. No data is deleted."
        confirmLabel="Archive"
        onConfirm={async () => {
          await archiveProject.mutateAsync();
          toast({ title: 'Project archived' });
        }}
      />
    </div>
  );
}
