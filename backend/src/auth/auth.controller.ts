import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  UseGuards,
} from '@nestjs/common';
import { AuthService } from './auth.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { RefreshTokenDto } from './dto/refresh-token.dto';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { CurrentUser } from './decorators/current-user.decorator';

/**
 * Route prefix is `/auth/*`, unprefixed — a deliberately temporary choice
 * pending the ADR-029 namespace standardization the corpus itself has not
 * finalized (Module_23 uses both `/auth/*` and `/api/v1/auth/*` internally;
 * module_22 uses `/api/v1/auth/*`; module_37/Module_29 use `/auth/*`). See
 * Module_39_Authentication_and_Identity_Foundation.md, "API Namespace"
 * section, for the full conflict and why this is the smallest-risk
 * temporary pick: a global prefix (e.g. `api/v1`) can be added later via
 * `app.setGlobalPrefix()` in main.ts without touching this controller.
 */
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register')
  register(@Body() dto: RegisterDto) {
    return this.authService.register(dto);
  }

  @HttpCode(HttpStatus.OK)
  @Post('login')
  login(@Body() dto: LoginDto) {
    return this.authService.login(dto);
  }

  @HttpCode(HttpStatus.OK)
  @Post('refresh')
  refresh(@Body() dto: RefreshTokenDto) {
    return this.authService.refresh(dto);
  }

  @HttpCode(HttpStatus.OK)
  @Post('logout')
  logout(@Body() dto: RefreshTokenDto) {
    return this.authService.logout(dto);
  }

  @UseGuards(JwtAuthGuard)
  @Get('me')
  me(@CurrentUser() user: { sub: string }) {
    return this.authService.getMe(user.sub);
  }
}
