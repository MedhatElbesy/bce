import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Pencil } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { LoadingState } from '@/components/states/LoadingState';
import { ForbiddenState, NotFoundState, NetworkErrorState } from '@/components/states/StatusStates';
import { toast } from '@/components/ui/use-toast';
import { ApiError } from '@/types/api';
import { useCompanyDashboardQuery, useCompanyQuery, useArchiveCompanyMutation, useLeaveCompanyMutation, useUpdateCompanyMutation } from '../queries';
import { CompanyFormDialog } from '../components/CompanyFormDialog';
import { ConfirmDialog } from '../components/ConfirmDialog';

function StatCard({ label, value, breakdown }: { label: string; value: number; breakdown?: string }) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium text-[var(--color-muted-foreground)]">{label}</CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-2xl font-semibold">{value}</p>
        {breakdown ? <p className="text-xs text-[var(--color-muted-foreground)]">{breakdown}</p> : null}
      </CardContent>
    </Card>
  );
}

export function CompanyDashboardPage({ companyId, canManage }: { companyId: string; canManage: boolean }) {
  const navigate = useNavigate();
  const companyQuery = useCompanyQuery(companyId);
  const dashboardQuery = useCompanyDashboardQuery(companyId);
  const updateCompany = useUpdateCompanyMutation(companyId);
  const archiveCompany = useArchiveCompanyMutation(companyId);
  const leaveCompany = useLeaveCompanyMutation(companyId);

  const [editOpen, setEditOpen] = useState(false);
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [leaveOpen, setLeaveOpen] = useState(false);

  if (companyQuery.isLoading || dashboardQuery.isLoading) return <LoadingState rows={4} />;

  const error = companyQuery.error ?? dashboardQuery.error;
  if (error) {
    if (error instanceof ApiError && error.isForbidden) return <ForbiddenState />;
    if (error instanceof ApiError && error.isNotFound) return <NotFoundState />;
    return (
      <NetworkErrorState
        onRetry={() => {
          void companyQuery.refetch();
          void dashboardQuery.refetch();
        }}
      />
    );
  }

  const company = companyQuery.data;
  const dashboard = dashboardQuery.data;
  if (!company || !dashboard) return <NotFoundState />;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-lg font-semibold">{company.name}</h1>
            {company.status === 'archived' ? <Badge variant="secondary">Archived</Badge> : null}
          </div>
          {company.description ? (
            <p className="mt-1 max-w-xl text-sm text-[var(--color-muted-foreground)]">{company.description}</p>
          ) : null}
        </div>
        <div className="flex shrink-0 gap-2">
          {canManage ? (
            <Button variant="outline" size="sm" onClick={() => setEditOpen(true)}>
              <Pencil className="mr-1 h-4 w-4" />
              Edit
            </Button>
          ) : null}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Members"
          value={dashboard.membership.activeCount}
          breakdown={`${dashboard.membership.invitedCount} invited`}
        />
        <StatCard
          label="Businesses"
          value={dashboard.businesses.total}
          breakdown={`${dashboard.businesses.active} active · ${dashboard.businesses.archived} archived`}
        />
        <StatCard
          label="Projects"
          value={dashboard.projects.total}
          breakdown={`${dashboard.projects.active} active · ${dashboard.projects.draft} draft · ${dashboard.projects.archived} archived`}
        />
        <StatCard
          label="Requirements"
          value={dashboard.requirements.total}
          breakdown={`${dashboard.requirements.inProgress} in progress · ${dashboard.requirements.completed} completed`}
        />
      </div>

      {canManage || company.status === 'active' ? (
        <>
          <Separator />
          <div className="flex flex-wrap gap-2">
            {canManage && company.status === 'active' ? (
              <Button variant="destructive" size="sm" onClick={() => setArchiveOpen(true)}>
                Archive company
              </Button>
            ) : null}
            <Button variant="outline" size="sm" onClick={() => setLeaveOpen(true)}>
              Leave company
            </Button>
          </div>
        </>
      ) : null}

      <CompanyFormDialog
        open={editOpen}
        onOpenChange={setEditOpen}
        title="Edit company"
        description="Update the company's name, description, or logo."
        submitLabel="Save changes"
        defaultValues={{ name: company.name, description: company.description ?? '', logo: company.logo ?? '' }}
        onSubmit={async (values) => {
          await updateCompany.mutateAsync(values);
          toast({ title: 'Company updated' });
        }}
      />

      <ConfirmDialog
        open={archiveOpen}
        onOpenChange={setArchiveOpen}
        title="Archive company"
        description="This company will be marked archived. Members keep their access; no data is deleted."
        confirmLabel="Archive"
        onConfirm={async () => {
          await archiveCompany.mutateAsync();
          toast({ title: 'Company archived' });
        }}
      />

      <ConfirmDialog
        open={leaveOpen}
        onOpenChange={setLeaveOpen}
        title="Leave company"
        description="You'll lose access to this company's projects, requirements, and library. You would need a new invitation to rejoin."
        confirmLabel="Leave"
        onConfirm={async () => {
          // "You are the last Company Admin" (403) — the service's own
          // invariant, not a rule reinvented on the frontend; a throw here
          // is caught and rendered inline by ConfirmDialog itself.
          await leaveCompany.mutateAsync();
          toast({ title: 'You left the company' });
          navigate('/w/personal');
        }}
      />
    </div>
  );
}
