import { useState } from 'react';
import { ChevronsUpDown, Building2, User, Plus } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';
import { useWorkspace } from '@/features/workspace/useWorkspace';
import { LAST_WORKSPACE_STORAGE_KEY } from '@/routes/pages/DashboardRedirectPage';
import { CompanyFormDialog } from '@/features/companies/components/CompanyFormDialog';
import { useCreateCompanyMutation } from '@/features/companies/queries';
import { toast } from '@/components/ui/use-toast';

function currentLabel(current: ReturnType<typeof useWorkspace>['current']): string {
  if (current.type === 'personal') return 'Personal';
  if (current.type === 'company') return current.companyName;
  if (current.type === 'business') return current.businessName;
  return 'Loading…';
}

export function WorkspaceSwitcher() {
  const { current, navigationContext } = useWorkspace();
  const navigate = useNavigate();
  const createCompany = useCreateCompanyMutation();
  const [createOpen, setCreateOpen] = useState(false);

  const go = (path: string) => {
    try {
      localStorage.setItem(LAST_WORKSPACE_STORAGE_KEY, path);
    } catch {
      // non-fatal — just means /dashboard won't remember this visit
    }
    navigate(path);
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" className="w-full justify-between">
            <span className="truncate">{currentLabel(current)}</span>
            <ChevronsUpDown className="h-4 w-4 shrink-0 opacity-50" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-64">
          <DropdownMenuItem onSelect={() => go('/w/personal')}>
            <User className="mr-2 h-4 w-4" />
            Personal
          </DropdownMenuItem>
          {navigationContext && navigationContext.companies.length > 0 ? (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuLabel>Companies</DropdownMenuLabel>
              {navigationContext.companies.map((company) => (
                <div key={company.id}>
                  <DropdownMenuItem onSelect={() => go(`/w/company/${company.id}`)}>
                    <Building2 className="mr-2 h-4 w-4" />
                    {company.name}
                  </DropdownMenuItem>
                  {company.businesses.map((business) => (
                    <DropdownMenuItem
                      key={business.id}
                      className="pl-8"
                      onSelect={() => go(`/w/company/${company.id}/business/${business.id}`)}
                    >
                      {business.name}
                    </DropdownMenuItem>
                  ))}
                </div>
              ))}
            </>
          ) : null}
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={() => setCreateOpen(true)}>
            <Plus className="mr-2 h-4 w-4" />
            Create company
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <CompanyFormDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        title="Create a company"
        description="You'll become its Company Admin."
        submitLabel="Create company"
        onSubmit={async (values) => {
          const created = await createCompany.mutateAsync(values);
          toast({ title: 'Company created', description: created.name });
          go(`/w/company/${created.id}`);
        }}
      />
    </>
  );
}
