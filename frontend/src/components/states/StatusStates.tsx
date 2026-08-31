import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';

// One shared shell for the "why nothing loaded" states (Module 61 Phase
// 13) — 401 is handled globally (redirect to /auth/login, see
// src/api/client.ts + ProtectedRoute), so it has no in-place render here.
function StatusShell({
  code,
  title,
  description,
  action,
}: {
  code: string;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-3 py-16 text-center">
      <span className="text-xs font-mono text-[var(--color-muted-foreground)]">{code}</span>
      <h2 className="text-lg font-semibold">{title}</h2>
      <p className="max-w-sm text-sm text-[var(--color-muted-foreground)]">{description}</p>
      {action}
    </div>
  );
}

export function ForbiddenState() {
  return (
    <StatusShell
      code="403"
      title="You don't have access to this"
      description="Your account doesn't have permission to view this resource. If you think this is wrong, ask a Company or Business admin to check your role."
      action={
        <Button asChild variant="outline" size="sm">
          <Link to="/dashboard">Back to dashboard</Link>
        </Button>
      }
    />
  );
}

export function NotFoundState() {
  return (
    <StatusShell
      code="404"
      title="Not found"
      description="This item doesn't exist, or you don't have access to it."
      action={
        <Button asChild variant="outline" size="sm">
          <Link to="/dashboard">Back to dashboard</Link>
        </Button>
      }
    />
  );
}

export function NetworkErrorState({ onRetry }: { onRetry?: () => void }) {
  return (
    <StatusShell
      code="Network"
      title="Couldn't reach the server"
      description="Check your connection and try again."
      action={
        onRetry ? (
          <Button size="sm" onClick={onRetry}>
            Retry
          </Button>
        ) : undefined
      }
    />
  );
}

export function ConflictState({ message }: { message?: string }) {
  return (
    <StatusShell
      code="409"
      title="This couldn't be saved"
      description={message ?? 'Someone else changed this in the meantime. Refresh and try again.'}
    />
  );
}

export function ValidationErrorBanner({ messages }: { messages: string[] }) {
  return (
    <div
      role="alert"
      className="rounded-[var(--radius)] border border-[var(--color-destructive)] bg-[var(--color-destructive)]/10 p-3 text-sm text-[var(--color-destructive)]"
    >
      <ul className="list-inside list-disc">
        {messages.map((m) => (
          <li key={m}>{m}</li>
        ))}
      </ul>
    </div>
  );
}
