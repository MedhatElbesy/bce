import { useState } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { LoadingState, EmptyState } from '@/components/states';
import { useMyContributions } from '../queries';
import { SubmitContributionDialog } from '../components/SubmitContributionDialog';
import type { ContributionStatus, ContributionType } from '@/types/contributions';

function getStatusColor(status: ContributionStatus) {
  switch (status) {
    case 'PENDING':
      return 'bg-yellow-100 text-yellow-800';
    case 'APPROVED':
      return 'bg-green-100 text-green-800';
    case 'REJECTED':
      return 'bg-red-100 text-red-800';
  }
}

function getTypeColor(type: ContributionType) {
  switch (type) {
    case 'FEATURE':
      return 'bg-blue-100 text-blue-800';
    case 'FLOW':
      return 'bg-purple-100 text-purple-800';
  }
}

export function MyContributionsPage() {
  const [showSubmitDialog, setShowSubmitDialog] = useState(false);
  const { data: contributions, isLoading } = useMyContributions();

  return (
    <div className="space-y-6 p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">My Contributions</h1>
          <p className="text-gray-600">View and manage your contributions to the System Library</p>
        </div>
        <Button onClick={() => setShowSubmitDialog(true)}>Submit Contribution</Button>
      </div>

      {isLoading ? (
        <LoadingState />
      ) : !contributions || contributions.length === 0 ? (
        <EmptyState title="No contributions yet" description="Submit a Feature or Flow from your library." />
      ) : (
        <div className="space-y-4">
          {contributions.map((contribution) => (
            <Card key={contribution.id} className="p-4">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 space-y-2">
                  <div className="flex items-center gap-2">
                    <h3 className="font-semibold">{contribution.itemName}</h3>
                    <Badge className={getTypeColor(contribution.type)}>{contribution.type}</Badge>
                    <Badge className={getStatusColor(contribution.status)}>{contribution.status}</Badge>
                  </div>
                  <p className="text-sm text-gray-600">
                    Submitted {new Date(contribution.createdAt).toLocaleDateString()}
                  </p>
                  {contribution.status === 'APPROVED' && contribution.pointsAwarded && (
                    <p className="text-sm font-medium text-green-700">+1 Point awarded</p>
                  )}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <SubmitContributionDialog open={showSubmitDialog} onOpenChange={setShowSubmitDialog} />
    </div>
  );
}
