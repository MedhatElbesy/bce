import { describe, expect, it } from 'vitest';
import { getNavItems } from './nav-config';

describe('getNavItems (workspace context parsing)', () => {
  it('Personal workspace exposes Dashboard/Projects/Library/Contributions', () => {
    const items = getNavItems({ type: 'personal' });
    expect(items.map((i) => i.label)).toEqual(['Dashboard', 'Projects', 'Library', 'Contributions']);
    expect(items.every((i) => i.to.startsWith('/w/personal'))).toBe(true);
  });

  it('Company workspace exposes Dashboard/Businesses/Projects/Library/Members/Subscription, scoped to companyId', () => {
    const items = getNavItems({ type: 'company', companyId: 'c1', companyName: 'Acme', role: 'company_admin' });
    expect(items.map((i) => i.label)).toEqual([
      'Dashboard',
      'Businesses',
      'Projects',
      'Library',
      'Members',
      'Subscription',
    ]);
    expect(items.every((i) => i.to.startsWith('/w/company/c1'))).toBe(true);
  });

  it('Business workspace exposes Dashboard/Projects/Members only, scoped to companyId+businessId', () => {
    const items = getNavItems({
      type: 'business',
      companyId: 'c1',
      companyName: 'Acme',
      role: 'ba_member',
      businessId: 'b1',
      businessName: 'Acme West',
    });
    expect(items.map((i) => i.label)).toEqual(['Dashboard', 'Projects', 'Members']);
    expect(items.every((i) => i.to.startsWith('/w/company/c1/business/b1'))).toBe(true);
  });

  it('returns no items while a workspace selection is unresolved', () => {
    expect(getNavItems({ type: 'unresolved' })).toEqual([]);
  });
});
