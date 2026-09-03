import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Plus, Archive } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { LoadingState } from '@/components/states/LoadingState';
import { EmptyState } from '@/components/states/EmptyState';
import { ForbiddenState, NotFoundState, NetworkErrorState } from '@/components/states/StatusStates';
import { toast } from '@/components/ui/use-toast';
import { ApiError } from '@/types/api';
import type { RequirementResponse } from '@/types/requirements';
import { useRequirementsQuery, useArchiveRequirementMutation } from '../queries';
import { RequirementRow } from '../components/RequirementRow';
import { CreateRequirementDialog } from '../components/CreateRequirementDialog';
import { EditRequirementDialog } from '../components/EditRequirementDialog';
import { ConfirmDialog } from '@/features/companies/components/ConfirmDialog';

export function RequirementsListPage({
  projectId,
  backTo,
  detailsPathFor,
  builderPathFor,
}: {
  projectId: string;
  backTo: string;
  detailsPathFor: (requirementId: string) => string;
  builderPathFor?: (requirementId: string) => string;
}) {
  const requirementsQuery = useRequirementsQuery(projectId);
  const [createOpen, setCreateOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<RequirementResponse | null>(null);
  const [archiveTarget, setArchiveTarget] = useState<RequirementResponse | null>(null);
  const archiveRequirement = useArchiveRequirementMutation(projectId, archiveTarget?.id ?? '');

  if (requirementsQuery.isLoading) return <LoadingState rows={5} />;

  if (requirementsQuery.error) {
    const err = requirementsQuery.error;
    if (err instanceof ApiError && err.isForbidden) return <ForbiddenState />;
    if (err instanceof ApiError && err.isNotFound) return <NotFoundState />;
    return <NetworkErrorState onRetry={() => void requirementsQuery.refetch()} />;
  }

  const requirements = requirementsQuery.data ?? [];
  const activeRequirements = requirements.filter((r) => r.status !== 'archived');
  const archivedRequirements = requirements.filter((r) => r.status === 'archived');

  return (
    <div className="flex flex-col gap-6">
      <Button asChild variant="ghost" size="sm" className="w-fit">
        <Link to={backTo}>
          <ArrowLeft className="mr-1 h-4 w-4" />
          Back to project
        </Link>
      </Button>

      <div className="flex items-center justify-between gap-4">
        <h1 className="text-lg font-semibold">Requirements</h1>
        <Button size="sm" onClick={() => setCreateOpen(true)}>
          <Plus className="mr-1 h-4 w-4" />
          Create Requirement
        </Button>
      </div>

      <Separator />

      {activeRequirements.length > 0 ? (
        <div className="flex flex-col gap-2">
          {activeRequirements.map((requirement) => (
            <div key={requirement.id} className="flex items-center gap-2">
              <div className="flex-1">
                <RequirementRow
                  requirement={requirement}
                  to={detailsPathFor(requirement.id)}
                />
              </div>
              <div className="flex shrink-0 gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setEditTarget(requirement);
                    setEditOpen(true);
                  }}
                >
                  Edit
                </Button>
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => setArchiveTarget(requirement)}
                >
                  <Archive className="h-4 w-4" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <EmptyState
          title="No requirements yet"
          description="Create a requirement to get started. Versions and content are added from the Builder."
        />
      )}

      {archivedRequirements.length > 0 ? (
        <>
          <Separator />
          <div className="flex flex-col gap-4">
            <h2 className="text-sm font-medium text-[var(--color-muted-foreground)]">Archived</h2>
            <div className="flex flex-col gap-2">
              {archivedRequirements.map((requirement) => (
                <RequirementRow
                  key={requirement.id}
                  requirement={requirement}
                  to={detailsPathFor(requirement.id)}
                />
              ))}
            </div>
          </div>
        </>
      ) : null}

      <CreateRequirementDialog
        projectId={projectId}
        open={createOpen}
        onOpenChange={setCreateOpen}
        onCreated={() => {
          setCreateOpen(false);
        }}
        builderPathFor={builderPathFor}
      />

      {editTarget ? (
        <EditRequirementDialog
          projectId={projectId}
          requirement={editTarget}
          open={editOpen}
          onOpenChange={(open) => {
            if (!open) setEditTarget(null);
            setEditOpen(open);
          }}
        />
      ) : null}

      <ConfirmDialog
        open={archiveTarget !== null}
        onOpenChange={(open) => {
          if (!open) setArchiveTarget(null);
        }}
        title="Archive requirement"
        description="This requirement will be marked archived. No data is deleted."
        confirmLabel="Archive"
        onConfirm={async () => {
          if (!archiveTarget) return;
          try {
            await archiveRequirement.mutateAsync();
            toast({ title: 'Requirement archived' });
          } catch (err) {
            toast({
              title: 'Error',
              description: err instanceof ApiError ? err.message : 'Something went wrong.',
              variant: 'destructive',
            });
          }
        }}
      />
    </div>
  );
}
