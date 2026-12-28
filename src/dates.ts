const DAY_MS = 86_400_000;

export function toDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function daysBefore(date: string, days: number): string {
  return toDate(new Date(Date.parse(`${date}T00:00:00Z`) - days * DAY_MS));
}
