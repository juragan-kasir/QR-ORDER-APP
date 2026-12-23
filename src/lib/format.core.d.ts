export declare const DEFAULT_TIMEZONE: string;

export declare const formatRupiah: (amount: number | string | null | undefined) => string;

export declare const formatQty: (value: number | string | null | undefined, unit?: string) => string;

export declare const formatDate: (
  value: Date | string | number | null | undefined,
  timeZone?: string
) => string;

export declare const formatTime: (
  value: Date | string | number | null | undefined,
  timeZone?: string
) => string;

export declare const formatDateTime: (
  value: Date | string | number | null | undefined,
  timeZone?: string
) => string;
