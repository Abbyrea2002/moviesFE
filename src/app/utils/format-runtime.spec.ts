import { formatRuntime } from './format-runtime';

describe('formatRuntime', () => {
  it('returns a placeholder for missing or non-finite runtimes', () => {
    expect(formatRuntime(null)).toBe('Not listed');
    expect(formatRuntime(undefined)).toBe('Not listed');
    expect(formatRuntime(Number.NaN)).toBe('Not listed');
    expect(formatRuntime(Number.POSITIVE_INFINITY)).toBe('Not listed');
  });

  it('formats runtimes shorter than an hour', () => {
    expect(formatRuntime(0)).toBe('0 mins');
    expect(formatRuntime(30)).toBe('30 mins');
    expect(formatRuntime(1)).toBe('1 min');
  });

  it('formats exact hours without a minutes suffix', () => {
    expect(formatRuntime(60)).toBe('1 hour');
    expect(formatRuntime(120)).toBe('2 hours');
  });

  it('formats hours and minutes and rounds fractional minutes', () => {
    expect(formatRuntime(162)).toBe('2 hours and 42 mins');
    expect(formatRuntime(61.6)).toBe('1 hour and 2 mins');
  });
});
