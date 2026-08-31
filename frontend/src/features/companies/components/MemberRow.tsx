import { MoreHorizontal } from 'lucide-react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import type { CompanyMemberResponse, CompanyRole } from '@/types/companies';

const roleLabel: Record<CompanyRole, string> = { company_admin: 'Company Admin', ba_member: 'BA Member' };
const statusVariant: Record<CompanyMemberResponse['status'], 'default' | 'secondary' | 'outline'> = {
  active: 'default',
  invited: 'secondary',
  removed: 'outline',
};

function initials(name: string) {
  return name
    .split(' ')
    .map((part) => part[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
}

export function MemberRow({
  member,
  canManage,
  isSelf,
  onChangeRole,
  onRemove,
}: {
  member: CompanyMemberResponse;
  /** Caller holds company_admin — a UX-only gate, the backend re-enforces via CompanyRoles(COMPANY_ADMIN) on every mutation. */
  canManage: boolean;
  isSelf: boolean;
  onChangeRole: (role: CompanyRole) => void;
  onRemove: () => void;
}) {
  const otherRole: CompanyRole = member.role === 'company_admin' ? 'ba_member' : 'company_admin';
  // Managing your own membership row here would duplicate the dedicated
  // "Leave company" action on the Overview page and risks a Company Admin
  // locking themselves out mid-edit — kept as a single entry point per
  // operation (judgment call, see Module_62 doc).
  const showActions = canManage && !isSelf && member.status !== 'removed';

  return (
    <div className="flex items-center justify-between gap-3 rounded-[var(--radius)] border border-[var(--color-border)] p-3">
      <div className="flex min-w-0 items-center gap-3">
        <Avatar>
          <AvatarFallback>{initials(member.user.name)}</AvatarFallback>
        </Avatar>
        <div className="min-w-0">
          <p className="truncate text-sm font-medium">
            {member.user.name}
            {isSelf ? ' (you)' : ''}
          </p>
          <p className="truncate text-xs text-[var(--color-muted-foreground)]">{member.user.email}</p>
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <Badge variant="outline">{roleLabel[member.role]}</Badge>
        {member.status !== 'active' ? (
          <Badge variant={statusVariant[member.status]}>{member.status}</Badge>
        ) : null}
        {showActions ? (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" aria-label={`Actions for ${member.user.name}`}>
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onSelect={() => onChangeRole(otherRole)}>
                Make {roleLabel[otherRole]}
              </DropdownMenuItem>
              <DropdownMenuItem className="text-[var(--color-destructive)]" onSelect={onRemove}>
                Remove from company
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        ) : null}
      </div>
    </div>
  );
}
