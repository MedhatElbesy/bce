import { Link } from 'react-router-dom';
import { Card, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import type { RequirementResponse } from '@/types/requirements';

const statusVariant: Record<RequirementResponse['status'], 'default' | 'secondary' | 'outline'> = {
  draft: 'outline',
  in_progress: 'default',
  completed: 'default',
  archived: 'secondary',
};

export function RequirementRow({ requirement, to }: { requirement: RequirementResponse; to: string }) {
  return (
    <Link
      to={to}
      className="block rounded-[var(--radius)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-ring)]"
    >
      <Card className="transition-colors hover:bg-[var(--color-accent)]">
        <CardHeader className="flex-row items-center justify-between gap-2 py-3">
          <CardTitle className="truncate text-base font-medium">{requirement.title}</CardTitle>
          <Badge variant={statusVariant[requirement.status]}>{requirement.status}</Badge>
        </CardHeader>
      </Card>
    </Link>
  );
}
