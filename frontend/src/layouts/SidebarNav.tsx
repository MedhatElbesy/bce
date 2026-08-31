import { NavLink } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAuth } from '@/features/auth/useAuth';
import { useWorkspace } from '@/features/workspace/useWorkspace';
import { getNavItems } from '@/features/navigation/nav-config';
import { WorkspaceSwitcher } from './WorkspaceSwitcher';

/** Rendered inside both the persistent desktop Sidebar and the mobile Sheet drawer (Module 61 Phase 16) — identical nav, different chrome. */
export function SidebarNav({ onNavigate }: { onNavigate?: () => void }) {
  const { user } = useAuth();
  const { current } = useWorkspace();
  const items = getNavItems(current);

  return (
    <div className="flex h-full flex-col gap-4">
      <WorkspaceSwitcher />
      <nav className="flex flex-1 flex-col gap-1">
        {items.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/w/personal'}
            onClick={onNavigate}
            className={({ isActive }) =>
              cn(
                'rounded-[var(--radius)] px-3 py-2 text-sm font-medium transition-colors hover:bg-[var(--color-accent)]',
                isActive ? 'bg-[var(--color-accent)] text-[var(--color-accent-foreground)]' : 'text-[var(--color-muted-foreground)]',
              )
            }
          >
            {item.label}
          </NavLink>
        ))}
      </nav>
      {user?.isSystemAdmin ? (
        <NavLink
          to="/system"
          onClick={onNavigate}
          className={({ isActive }) =>
            cn(
              'flex items-center gap-2 rounded-[var(--radius)] px-3 py-2 text-sm font-medium transition-colors hover:bg-[var(--color-accent)]',
              isActive ? 'bg-[var(--color-accent)] text-[var(--color-accent-foreground)]' : 'text-[var(--color-muted-foreground)]',
            )
          }
        >
          <ShieldCheck className="h-4 w-4" />
          System Admin
        </NavLink>
      ) : null}
    </div>
  );
}
