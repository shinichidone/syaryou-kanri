import { format, parseISO, differenceInDays, isAfter, isBefore, startOfMonth } from 'date-fns';
import { ja } from 'date-fns/locale';

export const formatDate = (dateStr: string | null | undefined): string => {
  if (!dateStr) return '未設定';
  try {
    return format(parseISO(dateStr), 'yyyy年M月d日', { locale: ja });
  } catch {
    return '不明';
  }
};

export const formatMonth = (dateStr: string | null | undefined): string => {
  if (!dateStr) return '未設定';
  try {
    return format(parseISO(dateStr), 'yyyy年M月', { locale: ja });
  } catch {
    return '不明';
  }
};

export const formatMonthKey = (dateStr: string): string => {
  try {
    return format(parseISO(dateStr), 'yyyy-MM');
  } catch {
    return dateStr;
  }
};

export const getCurrentMonth = (): string => {
  const d = startOfMonth(new Date());
  return format(d, 'yyyy-MM-dd');
};

export const getPrevMonth = (monthStr: string): string => {
  const d = parseISO(monthStr);
  d.setMonth(d.getMonth() - 1);
  return format(startOfMonth(d), 'yyyy-MM-dd');
};

export const daysUntil = (dateStr: string | null | undefined): number | null => {
  if (!dateStr) return null;
  try {
    return differenceInDays(parseISO(dateStr), new Date());
  } catch {
    return null;
  }
};

export const isExpired = (dateStr: string | null | undefined): boolean => {
  if (!dateStr) return false;
  try {
    return isBefore(parseISO(dateStr), new Date());
  } catch {
    return false;
  }
};

export const isSoon = (dateStr: string | null | undefined, days = 30): boolean => {
  if (!dateStr) return false;
  try {
    const d = parseISO(dateStr);
    const now = new Date();
    return isAfter(d, now) && differenceInDays(d, now) <= days;
  } catch {
    return false;
  }
};

export const formatYen = (amount: number | null | undefined): string => {
  if (amount == null) return '未設定';
  return `¥${amount.toLocaleString('ja-JP')}`;
};

export const formatKm = (km: number | null | undefined): string => {
  if (km == null) return '未設定';
  return `${km.toLocaleString('ja-JP')} km`;
};

export const getMonthRange = (months: number): string[] => {
  const result: string[] = [];
  const now = new Date();
  for (let i = months - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    result.push(format(d, 'yyyy-MM-dd'));
  }
  return result;
};
