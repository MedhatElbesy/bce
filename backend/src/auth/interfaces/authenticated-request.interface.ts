import { Request } from 'express';

/**
 * `user` here is deliberately just `{ sub }` — the guard never attaches
 * role/company/business data, because none of that lives in the JWT it
 * verified (V4 ADR-021/ADR-023).
 */
export interface AuthenticatedRequest extends Request {
  user: {
    sub: string;
  };
}
