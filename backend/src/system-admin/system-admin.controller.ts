import { Controller, Get, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { SystemAdminGuard } from './guards/system-admin.guard';

/**
 * Minimal proof that System Admin identification works end-to-end
 * (Module 49) — not the System Dashboard (Module 47's job, still not
 * started) and not System Library management (Module 44's still-open
 * gap, also not started here). A caller who reaches this endpoint has
 * been verified, server-side and freshly, to have `User.isSystemAdmin ===
 * true`; anyone else gets `401`/`403` from the guard chain before this
 * handler ever runs.
 */
@Controller('system-admin')
@UseGuards(JwtAuthGuard, SystemAdminGuard)
export class SystemAdminController {
  @Get('status')
  getStatus() {
    return { isSystemAdmin: true };
  }
}
