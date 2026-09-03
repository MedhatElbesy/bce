import { describe, expect, it } from 'vitest';
import { filterProjectsForScope } from './scope';
import type { ProjectResponse } from '@/types/projects';

function project(overrides: Partial<ProjectResponse>): ProjectResponse {
  return {
    id: 'p',
    ownerType: 'individual',
    name: 'Project',
    status: 'active',
    artifactType: 'USER_STORY',
    createdBy: 'u1',
    ...overrides,
  };
}

// GET /projects (findMine) returns one flat list spanning every workspace
// the caller can access (backend/src/projects/projects.service.ts —
// verified directly, no server-side filter param exists). This pure
// function is the only thing standing between that flat list and a
// cross-workspace/cross-tenant leak, so it is tested directly against
// mixed data rather than only through a component.
describe('filterProjectsForScope (workspace isolation for GET /projects)', () => {
  const personalProject = project({ id: 'personal-1', ownerType: 'individual', ownerUserId: 'u1' });
  const companyAProject = project({ id: 'ca-1', ownerType: 'company', companyId: 'company-a', businessId: 'biz-a1' });
  const companyAOtherBusinessProject = project({
    id: 'ca-2',
    ownerType: 'company',
    companyId: 'company-a',
    businessId: 'biz-a2',
  });
  const companyBProject = project({ id: 'cb-1', ownerType: 'company', companyId: 'company-b', businessId: 'biz-b1' });

  const allProjects = [personalProject, companyAProject, companyAOtherBusinessProject, companyBProject];

  it('Personal scope shows only individual-owned projects — never a Company project', () => {
    const result = filterProjectsForScope(allProjects, { kind: 'personal' });
    expect(result).toEqual([personalProject]);
  });

  it('Company A scope shows only Company A projects (across every Business) — never Company B', () => {
    const result = filterProjectsForScope(allProjects, { kind: 'company', companyId: 'company-a', businesses: [] });
    expect(result.map((p) => p.id).sort()).toEqual(['ca-1', 'ca-2']);
    expect(result.some((p) => p.companyId === 'company-b')).toBe(false);
  });

  it('Company B scope never includes a Company A id', () => {
    const result = filterProjectsForScope(allProjects, { kind: 'company', companyId: 'company-b', businesses: [] });
    expect(result).toEqual([companyBProject]);
  });

  it('Business scope shows only that Business — not a sibling Business in the same Company', () => {
    const result = filterProjectsForScope(allProjects, {
      kind: 'business',
      companyId: 'company-a',
      businessId: 'biz-a1',
    });
    expect(result).toEqual([companyAProject]);
  });

  it('an empty backend list produces an empty result for every scope', () => {
    expect(filterProjectsForScope([], { kind: 'personal' })).toEqual([]);
    expect(filterProjectsForScope([], { kind: 'company', companyId: 'x', businesses: [] })).toEqual([]);
    expect(filterProjectsForScope([], { kind: 'business', companyId: 'x', businessId: 'y' })).toEqual([]);
  });
});
