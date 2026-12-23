const DAY = 86_400_000;
const seoul = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul' });

export const today = (): string => seoul.format(new Date());
export const addDays = (date: string, days: number): string =>
  new Date(Date.parse(date) + days * DAY).toISOString().slice(0, 10);
/** Monday of the week that contains `date`. */
export const weekStart = (date: string): string => addDays(date, -((new Date(date).getUTCDay() + 6) % 7));
