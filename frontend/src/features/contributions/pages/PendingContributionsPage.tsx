import { useState } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { LoadingState, EmptyState } from '@/components/states';
import { toast } from '@/components/ui/use-toast';
import { usePendingContributions, useApproveContributionMutation, useRejectContributionMutation } from '../queries';
import { ApiError } from '@/types/api';
import type { ContributionType } from '@/types/contributions';

function getTypeColor(type: ContributionType) {
  switch (type) {
    case 'FEATURE':
      return 'bg-blue-100 text-blue-800';
    case 'FLOW':
      return 'bg-purple-100 text-purple-800';
  }
}

export function PendingContributionsPage() {
  const [actionInProgress, setActionInProgress] = useState<string | null>(null);
  const { data: contributions, isLoading } = usePendingContributions();
  const approveMutation = useApproveContributionMutation();
  const rejectMutation = useRejectContributionMutation();

  const handleApprove = async (id: string) => {
    setActionInProgress(id);
    try {
      await approveMutation.mutateAsync(id);
      toast({ title: 'Contribution approved' });
    } catch (err) {
      toast({
        title: 'Error',
        description: err instanceof ApiError ? err.message : 'Failed to approve contribution',
        variant: 'destructive',
      });
    } finally {
      setActionInProgress(null);
    }
  };

  const handleReject = async (id: string) => {
    setActionInProgress(id);
    try {
      await rejectMutation.mutateAsync(id);
      toast({ title: 'Contribution rejected' });
    } catch (err) {
      toast({
        title: 'Error',
        description: err instanceof ApiError ? err.message : 'Failed to reject contribution',
        variant: 'destructive',
      });
    } finally {
      setActionInProgress(null);
    }
  };

  return (
    <div className="space-y-6 p-6">
      <div>
        <h1 className="text-2xl font-bold">Pending Contributions</h1>
        <p className="text-gray-600">Review and approve contributions to the System Library</p>
      </div>

      {isLoading ? (
        <LoadingState />
      ) : !contributions || contributions.length === 0 ? (
        <EmptyState title="No pending contributions" description="All contributions have been reviewed." />
      ) : (
        <div className="space-y-4">
          {contributions.map((contribution) => (
            <Card key={contribution.id} className="p-4">
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 space-y-2">
                    <div className="flex items-center gap-2">
                      <h3 className="font-semibold">{contribution.itemName}</h3>
                      <Badge className={getTypeColor(contribution.type)}>{contribution.type}</Badge>
                    </div>
                    <p className="text-sm text-gray-600">
                      Submitted {new Date(contribution.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                </div>

                <div className="flex justify-end gap-2 border-t pt-4">
                  <Button
                    variant="outline"
                    onClick={() => handleReject(contribution.id)}
                    disabled={actionInProgress !== null}
                  >
                    {actionInProgress === contribution.id ? 'Rejecting…' : 'Reject'}
                  </Button>
                  <Button
                    onClick={() => handleApprove(contribution.id)}
                    disabled={actionInProgress !== null}
                  >
                    {actionInProgress === contribution.id ? 'Approving…' : 'Approve'}
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
