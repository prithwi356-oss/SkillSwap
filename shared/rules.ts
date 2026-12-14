export const STARTING_CREDITS = 10;
export const MAX_ACTIVE_BOOKINGS = 3;
export const CANCELLATION_FULL_REFUND_HOURS = 2;

export const CATEGORIES = [
  'Programming',
  'Design',
  'Music',
  'Languages',
  'Maths',
  'Video Editing',
  'Fitness',
  'Writing',
] as const;

export const LEVELS = ['Beginner', 'Intermediate', 'Advanced'] as const;
export const DURATIONS = [30, 60] as const;

export function calculateRefund(cost: number, msUntilStart: number): number {
  const hoursUntilStart = msUntilStart / (1000 * 60 * 60);
  if (hoursUntilStart >= CANCELLATION_FULL_REFUND_HOURS) {
    return cost;
  }
  return Math.floor(cost * 0.5);
}

export function slotsOverlap(
  startA: number,
  durationAMin: number,
  startB: number,
  durationBMin: number
): boolean {
  const endA = startA + durationAMin * 60 * 1000;
  const endB = startB + durationBMin * 60 * 1000;
  return startA < endB && startB < endA;
}

export function formatDateTime(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return 'Invalid date';
  return date.toLocaleString(undefined, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
}
