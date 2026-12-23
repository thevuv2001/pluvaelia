export const DAY = 86_400_000;

/** `2026-03-02`, `02/03/2026` and both with a time, as milliseconds without a time zone. */
export const readDate = (text: string): number | undefined => {
  const iso = /^(\d{4})[/-](\d{1,2})[/-](\d{1,2})(?:[\sT]+(\d{1,2}):(\d{2}))?$/.exec(text);
  const local = /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})(?:\s+(\d{1,2}):(\d{2}))?$/.exec(text);
  const found = iso ?? local;
  if (!found) {
    return undefined;
  }
  const [year, month, day] = (iso ? [1, 2, 3] : [3, 2, 1]).map((i) => Number(found[i]));
  const time = Date.UTC(year, month - 1, day, Number(found[4] ?? 0), Number(found[5] ?? 0));
  // 31/02 would roll over into March.
  return new Date(time).getUTCDate() === day && month <= 12 ? time : undefined;
};

const MONTHS = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ');

export const monthName = (time: number): string => {
  const month = new Date(time).getUTCMonth();
  return MONTHS[month];
};

/** Writes a date by a pattern of `YYYY`, `MM`, `MMM`, `DD`, `D`, `HH` and `mm`. */
export const writeDate = (time: number, pattern: string): string => {
  const date = new Date(time);
  const two = (value: number) => String(value).padStart(2, '0');
  return pattern.replace(/YYYY|YY|MMM|MM|DD|D|HH|mm/g, (part) => {
    switch (part) {
      case 'YYYY':
        return String(date.getUTCFullYear());
      case 'YY':
        return String(date.getUTCFullYear()).slice(2);
      case 'MMM':
        return monthName(time);
      case 'MM':
        return two(date.getUTCMonth() + 1);
      case 'DD':
        return two(date.getUTCDate());
      case 'D':
        return String(date.getUTCDate());
      case 'HH':
        return two(date.getUTCHours());
      default:
        return two(date.getUTCMinutes());
    }
  });
};
