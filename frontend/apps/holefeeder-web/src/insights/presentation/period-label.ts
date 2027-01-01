import { Language } from '@/shared/i18n/language';
import type { Period } from '../domain/overview';

const daysIn = (period: Period) => (Date.parse(period.end) - Date.parse(period.start)) / 86_400_000 + 1;

export const periodLabel = (period: Period) => {
  const days = daysIn(period);
  const options: Intl.DateTimeFormatOptions =
    days >= 360 ? { year: 'numeric' } : days >= 28 ? { month: 'short' } : { month: 'short', day: 'numeric' };
  return new Intl.DateTimeFormat(Language.locale(), { ...options, timeZone: 'UTC' }).format(new Date(period.start)).replace('.', '');
};

export const longPeriodLabel = (period: Period) => {
  const days = daysIn(period);
  const options: Intl.DateTimeFormatOptions =
    days >= 360 ? { year: 'numeric' } : days >= 28 ? { month: 'long', year: 'numeric' } : { dateStyle: 'medium' };
  return new Intl.DateTimeFormat(Language.locale(), { ...options, timeZone: 'UTC' }).format(new Date(period.start));
};
