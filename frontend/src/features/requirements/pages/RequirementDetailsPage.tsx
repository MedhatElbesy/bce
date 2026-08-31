import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Pencil, Archive, Wand2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { LoadingState } from '@/components/states/LoadingState';
import { ForbiddenState, NotFoundState, NetworkErrorState } from '@/components/states/StatusStates';
import { toast } from '@/components/ui/use-toast';
import { ApiError } from '@/types/api';
import { useRequirementQuery, useArchiveRequirementMutation } from '../queries';
import { VersionHistory } from '../components/VersionHistory';
import { EditRequirementDialog } from '../components/EditRequirementDialog';
import { ConfirmDialog } from '@/features/companies/components/ConfirmDialog';

const statusVariant: Record<string, 'default' | 'secondary' | 'outline'> = {
  draft: 'outline',
  in_progress: 'default',
  completed: 'default',
  archived: 'secondary',
};

export function RequirementDetailsPage({
  projectId,
  requirementId,
  backTo,
  builderPath,
}: {
  projectId: string;
  requirementId: string;
  backTo: string;
  builderPath: string;
}) {
  const requirementQuery = useRequirementQuery(projectId, requirementId);
  const archiveRequirement = useArchiveRequirementMutation(projectId, requirementId);
  const [editOpen, setEditOpen] = useState(false);
  const [archiveOpen, setArchiveOpen] = useState(false);

  if (requirementQuery.isLoading) return <LoadingState rows={5} />;

  if (requirementQuery.error) {
    const err = requirementQuery.error;
    if (err instanceof ApiError && err.isForbidden) return <ForbiddenState />;
    if (err instanceof ApiError && err.isNotFound) return <NotFoundState />;
    return <NetworkErrorState onRetry={() => void requirementQuery.refetch()} />;
  }

  const requirement = requirementQuery.data;
  if (!requirement) return <NotFoundState />;

  return (
    <div className="flex flex-col gap-6">
      <Button asChild variant="ghost" size="sm" className="w-fit">
        <Link to={backTo}>
          <ArrowLeft className="mr-1 h-4 w-4" />
          Back to requirements
        </Link>
      </Button>

      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-2">
          <h1 className="text-lg font-semibold">{requirement.title}</h1>
          <Badge variant={statusVariant[requirement.status]}>{requirement.status}</Badge>
        </div>
        <div className="flex shrink-0 gap-2">
          <Button variant="outline" size="sm" onClick={() => setEditOpen(true)}>
            <Pencil className="mr-1 h-4 w-4" />
            Edit
          </Button>
          {requirement.status !== 'archived' ? (
            <Button variant="destructive" size="sm" onClick={() => setArchiveOpen(true)}>
              <Archive className="h-4 w-4" />
            </Button>
          ) : null}
          <Button asChild variant="default" size="sm">
            <Link to={builderPath}>
              <Wand2 className="mr-1 h-4 w-4" />
              Open Builder
            </Link>
          </Button>
        </div>
      </div>

      <Separator />

      <div>
        <h2 className="mb-3 text-sm font-medium">Version history</h2>
        <VersionHistory projectId={projectId} requirement={requirement} />
      </div>

      <EditRequirementDialog
        projectId={projectId}
        requirement={requirement}
        open={editOpen}
        onOpenChange={setEditOpen}
      />

      <ConfirmDialog
        open={archiveOpen}
        onOpenChange={setArchiveOpen}
        title="Archive requirement"
        description="This requirement will be marked archived. No data is deleted."
        confirmLabel="Archive"
        onConfirm={async () => {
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
