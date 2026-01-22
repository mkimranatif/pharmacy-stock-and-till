// Currency formatting utilities for Bangladesh Taka (BDT)

export const CURRENCY_SYMBOL = '৳';
export const CURRENCY_CODE = 'BDT';

export const formatCurrency = (amount: number): string => {
  return `${CURRENCY_SYMBOL}${amount.toFixed(2)}`;
};

export const formatCurrencyShort = (amount: number): string => {
  return `${CURRENCY_SYMBOL}${Math.round(amount)}`;
};
