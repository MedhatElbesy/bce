/** One shared shell for every screen whose real implementation belongs to a later module (Module 61 Phase 18 — explicit non-scope). */
export function PlaceholderPage({ title, module }: { title: string; module: string }) {
  return (
    <div className="flex flex-col gap-2 rounded-[var(--radius)] border border-dashed border-[var(--color-border)] p-10">
      <h1 className="text-lg font-semibold">{title}</h1>
      <p className="text-sm text-[var(--color-muted-foreground)]">
        This screen isn't built yet — {module} implements it. The route, layout, and workspace context around it
        are already live.
      </p>
    </div>
  );
}
