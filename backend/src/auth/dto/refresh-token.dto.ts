import { IsNotEmpty, IsString } from 'class-validator';

/** Shared by POST /auth/refresh and POST /auth/logout — both take only the raw refresh token. */
export class RefreshTokenDto {
  @IsString()
  @IsNotEmpty()
  refreshToken: string;
}
