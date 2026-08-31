/**
 * The ENTIRE JWT payload contract for both token types (V4 ADR-021: minimal
 * payload only). `sub` is the User id; `tokenType` disambiguates an access
 * token from a refresh token so one cannot be replayed as the other. No
 * role, permission, companyId, or businessId ever belongs here — those are
 * always resolved server-side from MongoDB on each request.
 */
export interface JwtPayload {
  sub: string;
  tokenType: 'access' | 'refresh';
}
