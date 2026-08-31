import { useSyncExternalStore } from 'react';

export interface ToastItem {
  id: string;
  title: string;
  description?: string;
  variant?: 'default' | 'destructive';
}

// Minimal external store (no context provider needed) — same pattern
// shadcn/ui's own use-toast hook uses, kept intentionally small since this
// foundation module only needs "show a message," not a queue/undo system.
let toasts: ToastItem[] = [];
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((listener) => listener());
}

function dismiss(id: string) {
  toasts = toasts.filter((t) => t.id !== id);
  emit();
}

export function toast(item: Omit<ToastItem, 'id'>) {
  const id = crypto.randomUUID();
  toasts = [...toasts, { ...item, id }];
  emit();
  setTimeout(() => dismiss(id), 5000);
  return id;
}

export function useToasts() {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => toasts,
  );
}

export { dismiss as dismissToast };
