export interface ParsedApiError {
  message: string;
  fields: string[];
}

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

      if (msg.includes('admin')) {
        return { message: 'Admin access is required to perform this action.', fields: [] };
      }
      if (msg.includes('cancel')) {
        return { message: 'Your session has been logged out. Please log in again.', fields: [] };
      }
      if (msg.includes('missing') || msg.includes('invalid')) {
        return { message: 'You must be logged in to perform this action.', fields: [] };
      }

      return {
        message: backendMsg || 'You must be logged in to perform this action.',
        fields: [],
      };

    case 403:
      if (msg.includes('edit')) {
        return { message: 'You can only edit your own reviews.', fields: [] };
      }
      if (msg.includes('delete')) {
        return { message: 'You can only delete your own reviews.', fields: [] };
      }
      return {
        message: backendMsg || 'You do not have permission to perform this action.',
        fields: [],
      };

    case 404:
    //   if (msg.includes('review')) {
    //     return { message: 'This review could not be found (it may have already been deleted).', fields: [] };
    //   }
      if (msg.includes('movie')) {
        return { message: 'This movie could not be found.', fields: [] };
      }
      if (msg.includes('user')) {
        return { message: 'Your user account could not be found. Please log in again.', fields: [] };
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