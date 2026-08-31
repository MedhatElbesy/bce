import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { UsersService } from '../../users/users.service';
import { AuthenticatedRequest } from '../../auth/interfaces/authenticated-request.interface';

/**
 * The System-level authorization boundary (Module 49). Must run after
 * `JwtAuthGuard`, so `request.user.sub` is already the verified identity —
 * this guard trusts nothing else from the token. It re-reads `User`
 * fresh from the database on every request (never cached, never derived
 * from CompanyMembership/BusinessMembership/JWT), so revoking
 * `isSystemAdmin` takes effect on the very next request, exactly like
 * every other authorization check in this codebase.
 */
@Injectable()
export class SystemAdminGuard implements CanActivate {
  constructor(private readonly usersService: UsersService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();

    const user = await this.usersService.findById(request.user.sub);
    if (!user) {
      throw new UnauthorizedException('User no longer exists.');
    }
    if (!user.isSystemAdmin) {
      throw new ForbiddenException('System Administrator access required.');
    }

    return true;
  }
}
