import { parseApiError } from './api-error';

describe('parseApiError', () => {
  it('returns the backend validation message and fields for HTTP 400', () => {
    expect(
      parseApiError({ status: 400, error: { error: 'Invalid movie', fields: ['title'] } }),
    ).toEqual({
      message: 'Invalid movie',
      fields: ['title'],
    });
    expect(parseApiError({ status: 400, error: {} }).message).toBe(
      'Invalid data submitted. Please check your inputs.',
    );
  });

  it('maps HTTP 401 authentication and session errors', () => {
    expect(
      parseApiError({ status: 401, error: { error: 'Bad username or password' } }).message,
    ).toBe('Invalid username or password. Please try again.');
    expect(
      parseApiError({ status: 401, error: { error: 'Authentication required' } }).message,
    ).toBe('Please enter both your username and password to log in.');
    expect(parseApiError({ status: 401, error: { error: 'Request cancelled' } }).message).toBe(
      'Your session has been logged out. Please log in again.',
    );
    expect(parseApiError({ status: 401, error: {} }).message).toBe(
      'You must be logged in to perform this action.',
    );
  });

  it('maps HTTP 404 movie and user errors', () => {
    expect(parseApiError({ status: 404, error: { error: 'Movie missing' } }).message).toBe(
      'This movie could not be found.',
    );
    expect(parseApiError({ status: 404, error: { error: 'User missing' } }).message).toBe(
      'Your user account could not be found. Please log in again.',
    );
    expect(parseApiError({ status: 404, error: {} }).message).toBe(
      'The requested item could not be found.',
    );
  });

  it('returns the generic server message for HTTP 500', () => {
    expect(parseApiError({ status: 500, error: { error: 'Internal details' } })).toEqual({
      message: 'Server error. Please try again later.',
      fields: [],
    });
  });

  it('preserves backend messages and fields for other statuses', () => {
    expect(
      parseApiError({ status: 403, error: { message: 'Forbidden', fields: ['role'] } }),
    ).toEqual({
      message: 'Forbidden',
      fields: ['role'],
    });
    expect(parseApiError({ status: 0 })).toEqual({ message: '', fields: [] });
  });
});
