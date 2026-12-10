/**
 * Formats a runtime in minutes as hours and minutes.
 * @param runtime Runtime length in minutes, or null when it is unavailable.
 * @returns A human-readable runtime or "Not listed" for unavailable values.
 */
export function formatRuntime(runtime: number | null | undefined): string {
  if (runtime == null || !Number.isFinite(runtime)) {
    return 'Not listed';
  }

  const totalMinutes = Math.round(runtime);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  const hourText = `${hours} ${hours === 1 ? 'hour' : 'hours'}`;
  const minuteText = `${minutes} ${minutes === 1 ? 'min' : 'mins'}`;

  if (hours === 0) {
    return minuteText;
  }

  return minutes === 0 ? hourText : `${hourText} and ${minuteText}`;
}
