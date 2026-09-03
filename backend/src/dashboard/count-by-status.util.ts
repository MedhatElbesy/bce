/**
 * Shared by Personal/Company/System dashboard services (Modules 47/50) —
 * extracted here once a third call site made the duplication real, not
 * speculative. Takes a bound `countDocuments` closure rather than a
 * `Model<T>` directly, deliberately avoiding passing Mongoose's `Model<T>`
 * through a generic parameter (see `ProjectsService.update()`'s equivalent
 * choice, Module 42, for why that specific generic pattern is a real
 * type-safety risk, not just a style preference).
 */
export async function countByStatus<S extends string>(
  countFn: (filter: Record<string, unknown>) => Promise<number>,
  baseFilter: Record<string, unknown>,
  statuses: readonly S[],
): Promise<Record<S, number> & { total: number }> {
  const counts = await Promise.all(
    statuses.map((status) => countFn({ ...baseFilter, status })),
  );
  const result: Record<S, number> & { total: number } = { total: 0 } as any;
  statuses.forEach((status, index) => {
    (result as Record<string, number>)[status] = counts[index];
    result.total += counts[index];
  });
  return result;
}
