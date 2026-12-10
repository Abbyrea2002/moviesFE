/** @description User-facing message and field-level errors parsed from an API response. */
export interface ParsedApiError {
  /** @description Message suitable for display in the interface. */
  message: string;
  /** @description Names of fields rejected by the API, when provided. */
  fields: string[];
}

/**
 * Converts a backend or HTTP error into a message and field errors for the UI.
 * @param err Error object returned by an HTTP request.
 * @returns Parsed error details with a user-facing message.
 */
export function parseApiError(err: any): ParsedApiError {
  const status = err?.status;
  const backendMsg: string = err?.error?.error || err?.error?.message || '';
  const msg = backendMsg.toLowerCase();
  const fields: string[] = Array.isArray(err?.error?.fields) ? err.error.fields : [];

  switch (status) {
    case 400:
      return {
        message: backendMsg || 'Invalid data submitted. Please check your inputs.',
        fields,
      };

    case 401:
      if (msg.includes('bad username') || msg.includes('bad password')) {
        return { message: 'Invalid username or password. Please try again.', fields: [] };
      }
      if (msg.includes('authen')) {
        return { message: 'Please enter both your username and password to log in.', fields: [] };
      }
      if (msg.includes('cancel')) {
        return { message: 'Your session has been logged out. Please log in again.', fields: [] };
      }

      return {
        message: backendMsg || 'You must be logged in to perform this action.',
        fields: [],
      };

    case 404:
      if (msg.includes('movie')) {
        return { message: 'This movie could not be found.', fields: [] };
      }
      if (msg.includes('user')) {
        return {
          message: 'Your user account could not be found. Please log in again.',
          fields: [],
        };
      }
      return {
        message: backendMsg || 'The requested item could not be found.',
        fields: [],
      };

    case 500:
      return {
        message: 'Server error. Please try again later.',
        fields: [],
      };

    default:
      return {
        message: backendMsg,
        fields,
      };
  }
}
