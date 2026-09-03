import { Module } from '@nestjs/common';
import { SystemAdminController } from './system-admin.controller';
import { SystemAdminGuard } from './guards/system-admin.guard';
import { AuthModule } from '../auth/auth.module';
import { UsersModule } from '../users/users.module';

/**
 * System Admin identification & authorization (Module 49) — resolves
 * Module 47's blocker ("no defined mechanism for identifying a System
 * Administrator"). Exports `SystemAdminGuard` so a future System
 * Dashboard/System Library module can reuse it unchanged, the same way
 * `ProjectAccessGuard`/`CompanyMembershipGuard`/`LibraryAccessGuard` are
 * already reused across this codebase — not duplicated per module.
 */
@Module({
  imports: [AuthModule, UsersModule],
  controllers: [SystemAdminController],
  providers: [SystemAdminGuard],
  exports: [SystemAdminGuard, UsersModule],
})
export class SystemAdminModule {}
