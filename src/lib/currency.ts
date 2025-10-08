// Currency formatting utilities

export interface CurrencyConfig {
  code: string;
  symbol: string;
  name: string;
  locale: string;
}

export const SUPPORTED_CURRENCIES: Record<string, CurrencyConfig> = {
  MYR: {
    code: 'MYR',
    symbol: 'RM',
    name: 'Malaysian Ringgit',
    locale: 'ms-MY'
  },
  USD: {
    code: 'USD',
    symbol: '$',
    name: 'US Dollar',
    locale: 'en-US'
  },
  EUR: {
    code: 'EUR',
    symbol: '€',
    name: 'Euro',
    locale: 'de-DE'
  },
  GBP: {
    code: 'GBP',
    symbol: '£',
    name: 'British Pound',
    locale: 'en-GB'
  },
  SGD: {
    code: 'SGD',
    symbol: 'S$',
    name: 'Singapore Dollar',
    locale: 'en-SG'
  },
  JPY: {
    code: 'JPY',
    symbol: '¥',
    name: 'Japanese Yen',
    locale: 'ja-JP'
  },
  AUD: {
    code: 'AUD',
    symbol: 'A$',
    name: 'Australian Dollar',
    locale: 'en-AU'
  },
  CAD: {
    code: 'CAD',
    symbol: 'C$',
    name: 'Canadian Dollar',
    locale: 'en-CA'
  },
  CHF: {
    code: 'CHF',
    symbol: 'CHF',
    name: 'Swiss Franc',
    locale: 'de-CH'
  },
  CNY: {
    code: 'CNY',
    symbol: '¥',
    name: 'Chinese Yuan',
    locale: 'zh-CN'
  },
  INR: {
    code: 'INR',
    symbol: '₹',
    name: 'Indian Rupee',
    locale: 'en-IN'
  },
  THB: {
    code: 'THB',
    symbol: '฿',
    name: 'Thai Baht',
    locale: 'th-TH'
  },
  VND: {
    code: 'VND',
    symbol: '₫',
    name: 'Vietnamese Dong',
    locale: 'vi-VN'
  },
  IDR: {
    code: 'IDR',
    symbol: 'Rp',
    name: 'Indonesian Rupiah',
    locale: 'id-ID'
  },
  PHP: {
    code: 'PHP',
    symbol: '₱',
    name: 'Philippine Peso',
    locale: 'en-PH'
  }
};

/**
 * Format amount with currency symbol and proper locale formatting
 * Returns a string that can break properly between symbol and number
 */
export function formatCurrency(amount: number, currencyCode: string = 'MYR'): string {
  const currency = SUPPORTED_CURRENCIES[currencyCode] || SUPPORTED_CURRENCIES.MYR;
  
  // Format the number with proper thousands separators
  const formattedAmount = amount.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  
  // Use a regular space that allows line breaking between symbol and number
  return `${currency.symbol} ${formattedAmount}`;
}

/**
 * Format currency for display with controlled line breaking
 * Returns an object with symbol and amount for custom rendering
 */
export function formatCurrencyParts(amount: number, currencyCode: string = 'MYR'): { symbol: string; amount: string } {
  const currency = SUPPORTED_CURRENCIES[currencyCode] || SUPPORTED_CURRENCIES.MYR;
  const formattedAmount = amount.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  
  return {
    symbol: currency.symbol,
    amount: formattedAmount
  };
}

/**
 * Smart currency formatting that conditionally breaks lines based on content length
 * Returns an object indicating whether to use line breaks and the formatted parts
 */
export function formatCurrencySmart(amount: number, currencyCode: string = 'MYR'): {
  shouldBreak: boolean;
  symbol: string;
  amount: string;
  fullText: string;
} {
  const currency = SUPPORTED_CURRENCIES[currencyCode] || SUPPORTED_CURRENCIES.MYR;
  const formattedAmount = amount.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const fullText = `${currency.symbol} ${formattedAmount}`;
  
  // Determine if we should break based on text length
  // Break if the full text is longer than 10 characters (e.g., "RM 0.00" = 7 chars, "RM 999.99" = 9 chars, "RM 1,000.00" = 11 chars)
  const shouldBreak = fullText.length > 10;
  
  return {
    shouldBreak,
    symbol: currency.symbol,
    amount: formattedAmount,
    fullText
  };
}

/**
 * Format amount with currency symbol (short format)
 */
export function formatCurrencyShort(amount: number, currencyCode: string = 'MYR'): string {
  const currency = SUPPORTED_CURRENCIES[currencyCode] || SUPPORTED_CURRENCIES.MYR;
  
  if (Math.abs(amount) >= 1000000) {
    return `${currency.symbol}${(amount / 1000000).toFixed(1)}M`;
  } else if (Math.abs(amount) >= 1000) {
    return `${currency.symbol}${(amount / 1000).toFixed(1)}K`;
  }
  
  return formatCurrency(amount, currencyCode);
}

/**
 * Get currency symbol only
 */
export function getCurrencySymbol(currencyCode: string = 'MYR'): string {
  const currency = SUPPORTED_CURRENCIES[currencyCode] || SUPPORTED_CURRENCIES.MYR;
  return currency.symbol;
}

/**
 * Get currency name
 */
export function getCurrencyName(currencyCode: string = 'MYR'): string {
  const currency = SUPPORTED_CURRENCIES[currencyCode] || SUPPORTED_CURRENCIES.MYR;
  return currency.name;
}

/**
 * Get all supported currencies as options for select dropdown
 */
export function getCurrencyOptions(): Array<{ value: string; label: string }> {
  return Object.values(SUPPORTED_CURRENCIES).map(currency => ({
    value: currency.code,
    label: `${currency.code} - ${currency.name}`
  }));
}