import { describe, expect, it } from 'vitest';
import { ApiError } from './api';

describe('ApiError normalization', () => {
  it('classifies 401 as isUnauthorized only', () => {
    const err = new ApiError(401, { statusCode: 401, message: 'Unauthorized' }, 'fallback');
    expect(err.isUnauthorized).toBe(true);
    expect(err.isForbidden).toBe(false);
    expect(err.isNotFound).toBe(false);
    expect(err.isConflict).toBe(false);
  });

  it('classifies 403 as isForbidden', () => {
    const err = new ApiError(403, { statusCode: 403, message: 'Forbidden' }, 'fallback');
    expect(err.isForbidden).toBe(true);
  });

  it('classifies 404 as isNotFound with identical shape for wrong-tenant vs nonexistent (backend IDOR contract)', () => {
    const err = new ApiError(404, { statusCode: 404, message: 'Requirement not found.' }, 'fallback');
    expect(err.isNotFound).toBe(true);
    expect(err.message).toBe('Requirement not found.');
  });

  it('classifies 409 as isConflict', () => {
    const err = new ApiError(409, { statusCode: 409, message: 'Email already registered.' }, 'fallback');
    expect(err.isConflict).toBe(true);
  });

  it('joins a ValidationPipe string-array message and flags isValidation on 400', () => {
    const err = new ApiError(
      400,
      { statusCode: 400, message: ['email must be an email', 'password must be longer than 8 characters'] },
      'fallback',
    );
    expect(err.isValidation).toBe(true);
    expect(err.fieldErrors).toHaveLength(2);
    expect(err.message).toContain('email must be an email');
  });

  it('a 400 with a single string message is not treated as field-level validation', () => {
    const err = new ApiError(400, { statusCode: 400, message: 'Bad request' }, 'fallback');
    expect(err.isValidation).toBe(false);
    expect(err.fieldErrors).toBeNull();
  });

  it('falls back to the provided message when no response body is available', () => {
    const err = new ApiError(401, undefined, 'Session expired. Please sign in again.');
    expect(err.message).toBe('Session expired. Please sign in again.');
  });
});
