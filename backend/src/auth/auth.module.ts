import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { UsersModule } from '../users/users.module';
import { RefreshTokensModule } from '../refresh-tokens/refresh-tokens.module';

@Module({
  imports: [
    ConfigModule,
    // No default secret/expiry here — access and refresh tokens use separate
    // secrets (JWT_ACCESS_SECRET / JWT_REFRESH_SECRET) passed explicitly on
    // every sign/verify call, so a shared default would go unused anyway.
    JwtModule.register({}),
    UsersModule,
    RefreshTokensModule,
  ],
  controllers: [AuthController],
  providers: [AuthService, JwtAuthGuard],
  exports: [JwtAuthGuard, JwtModule],
})
export class AuthModule {}
