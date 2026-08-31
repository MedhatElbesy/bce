import {
  ExecutionContext,
  ForbiddenException,
  UnauthorizedException,
} from '@nestjs/common';
import { SystemAdminGuard } from './system-admin.guard';
import { UsersService } from '../../users/users.service';

function contextFor(userId: string) {
  const request = { user: { sub: userId } };
  return {
    switchToHttp: () => ({ getRequest: () => request }),
  } as unknown as ExecutionContext;
}

describe('SystemAdminGuard', () => {
  const usersService = { findById: jest.fn() } as unknown as UsersService;
  let guard: SystemAdminGuard;

  const userId = 'user-1';

  beforeEach(() => {
    jest.clearAllMocks();
    guard = new SystemAdminGuard(usersService);
  });

  it('allows a user with isSystemAdmin=true', async () => {
    (usersService.findById as jest.Mock).mockResolvedValue({
      _id: userId,
      isSystemAdmin: true,
    });
    await expect(guard.canActivate(contextFor(userId))).resolves.toBe(true);
  });

  it('rejects a normal user (isSystemAdmin=false) with ForbiddenException', async () => {
    (usersService.findById as jest.Mock).mockResolvedValue({
      _id: userId,
      isSystemAdmin: false,
    });
    await expect(guard.canActivate(contextFor(userId))).rejects.toBeInstanceOf(
      ForbiddenException,
    );
  });

  it('rejects when the user no longer exists, with UnauthorizedException (not Forbidden)', async () => {
    (usersService.findById as jest.Mock).mockResolvedValue(null);
    await expect(guard.canActivate(contextFor('gone'))).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it('does not infer System Admin from anything else on the user object — only the isSystemAdmin field is read', async () => {
    // A user who happens to look like a "Company Admin" in shape (extra
    // fields a caller might mistakenly think matter) is still rejected
    // unless isSystemAdmin is explicitly true — the guard never looks at
    // CompanyMembership/BusinessMembership at all, it doesn't even have
    // those models injected.
    (usersService.findById as jest.Mock).mockResolvedValue({
      _id: userId,
      isSystemAdmin: false,
      role: 'company_admin',
      companyId: 'some-company',
    });
    await expect(guard.canActivate(contextFor(userId))).rejects.toBeInstanceOf(
      ForbiddenException,
    );
  });

  it('re-reads the database on every call — a revoked admin is rejected on the very next check', async () => {
    (usersService.findById as jest.Mock).mockResolvedValueOnce({
      _id: userId,
      isSystemAdmin: true,
    });
    await expect(guard.canActivate(contextFor(userId))).resolves.toBe(true);

    (usersService.findById as jest.Mock).mockResolvedValueOnce({
      _id: userId,
      isSystemAdmin: false,
    });
    await expect(guard.canActivate(contextFor(userId))).rejects.toBeInstanceOf(
      ForbiddenException,
    );
  });
});
