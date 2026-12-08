import { formatRuntime } from './format-runtime';

describe('formatRuntime', () => {
  it('formats a runtime as hours and minutes', () => {
    expect(formatRuntime(162)).toBe('2 hours and 42 mins');
  });

  it('omits zero minutes and handles missing values', () => {
    expect(formatRuntime(60)).toBe('1 hour');
    expect(formatRuntime(null)).toBe('Not listed');
  });
});
