import { useState } from 'react';
import { History, RotateCcw } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { LoadingState } from '@/components/states/LoadingState';
import { EmptyState } from '@/components/states/EmptyState';
import { ConflictState, NetworkErrorState } from '@/components/states/StatusStates';
import { ConfirmDialog } from '@/features/companies/components/ConfirmDialog';
import { toast } from '@/components/ui/use-toast';
import { ApiError } from '@/types/api';
import type { RequirementResponse, RequirementVersionResponse } from '@/types/requirements';
import { useRequirementVersionsQuery, useRestoreVersionMutation } from '../queries';

/**
 * Read-only historical data (Phase 11): every field shown here comes
 * straight from the persisted RequirementVersion document — nothing is
 * re-rendered, and the current Library/Template/GenerationRule state is
 * never fetched to reconstruct a historical version.
 */
export function VersionHistory({
  projectId,
  requirement,
}: {
  projectId: string;
  requirement: RequirementResponse;
}) {
  const versionsQuery = useRequirementVersionsQuery(projectId, requirement.id);
  const restoreVersion = useRestoreVersionMutation(projectId, requirement.id);
  const [restoreTarget, setRestoreTarget] = useState<RequirementVersionResponse | null>(null);
  const [conflict, setConflict] = useState<string | null>(null);

  if (versionsQuery.isLoading) return <LoadingState rows={2} />;

  if (versionsQuery.error) {
    const err = versionsQuery.error;
    if (err instanceof ApiError && err.isConflict) return <ConflictState message={err.message} />;
    return <NetworkErrorState onRetry={() => void versionsQuery.refetch()} />;
  }

  const versions = versionsQuery.data ?? [];
  if (versions.length === 0) {
    return <EmptyState title="No versions yet" description="Versions are created from the Builder." />;
  }

  const sorted = [...versions].sort((a, b) => b.versionNumber - a.versionNumber);

  return (
    <div className="flex flex-col gap-3">
      {sorted.map((version) => {
        const isCurrent = version.id === requirement.currentVersionId;
        return (
          <Card key={version.id}>
            <CardHeader className="flex-row items-center justify-between gap-2 py-3">
              <CardTitle className="flex items-center gap-2 text-sm font-medium">
                <History className="h-4 w-4" />
                Version {version.versionNumber}
                {isCurrent ? <Badge>Current</Badge> : null}
              </CardTitle>
              <div className="flex items-center gap-2">
                <span className="text-xs text-[var(--color-muted-foreground)]">
                  {new Date(version.createdAt).toLocaleString()}
                </span>
                {!isCurrent ? (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setConflict(null);
                      setRestoreTarget(version);
                    }}
                  >
                    <RotateCcw className="mr-1 h-4 w-4" />
                    Restore
                  </Button>
                ) : null}
              </div>
            </CardHeader>
            <CardContent className="flex flex-col gap-2 pt-0">
              <p className="text-sm font-medium">{version.renderedOutput.userStoryTitle}</p>
              <p className="whitespace-pre-wrap text-sm text-[var(--color-muted-foreground)]">
                {version.renderedOutput.userStoryDescription}
              </p>
              {version.renderedOutput.acceptanceCriteria.length > 0 ? (
                <>
                  <Separator className="my-1" />
                  <ul className="flex flex-col gap-1">
                    {version.renderedOutput.acceptanceCriteria.map((ac, i) => (
                      <li key={i} className="text-xs text-[var(--color-muted-foreground)]">
                        Given {ac.given}, when {ac.when}, then {ac.then}
                      </li>
                    ))}
                  </ul>
                </>
              ) : null}
            </CardContent>
          </Card>
        );
      })}

      {conflict ? <ConflictState message={conflict} /> : null}

      <ConfirmDialog
        open={restoreTarget !== null}
        onOpenChange={(open) => {
          if (!open) setRestoreTarget(null);
        }}
        title={`Restore version ${restoreTarget?.versionNumber ?? ''}`}
        description="This creates a new version copying this version's content. The historical version itself is never changed, and the requirement's status is not affected."
        confirmLabel="Restore"
        confirmVariant="default"
        onConfirm={async () => {
          if (!restoreTarget) return;
          try {
            await restoreVersion.mutateAsync(restoreTarget.versionNumber);
            toast({ title: 'Version restored' });
          } catch (err) {
            if (err instanceof ApiError && err.isConflict) {
              setConflict(err.message);
            }
            throw err;
          }
        }}
      />
    </div>
  );
}
