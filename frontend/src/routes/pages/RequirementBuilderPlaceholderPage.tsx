import { useParams } from 'react-router-dom';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { NotFoundState } from '@/components/states/StatusStates';

export function RequirementBuilderPlaceholderPage() {
  const { projectId, requirementId, companyId, businessId } = useParams<{
    companyId?: string;
    businessId?: string;
    projectId: string;
    requirementId: string;
  }>();

  if (!projectId || !requirementId) return <NotFoundState />;

  const detailsPath = companyId
    ? businessId
      ? `/w/company/${companyId}/business/${businessId}/projects/${projectId}/requirements/${requirementId}`
      : `/w/company/${companyId}/projects/${projectId}/requirements/${requirementId}`
    : `/w/personal/projects/${projectId}/requirements/${requirementId}`;

  return (
    <div className="flex flex-col gap-6">
      <Button asChild variant="ghost" size="sm" className="w-fit">
        <Link to={detailsPath}>
          <ArrowLeft className="mr-1 h-4 w-4" />
          Back to requirement
        </Link>
      </Button>

      <div className="rounded-lg border border-dashed p-6">
        <h1 className="mb-2 text-lg font-semibold">Requirement Builder</h1>
        <p className="text-sm text-[var(--color-muted-foreground)]">
          The Requirement Builder interface is a future module. For now, requirements are managed from the Requirements list and details screens.
        </p>
      </div>
    </div>
  );
}
