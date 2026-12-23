import React from 'react';
import type { PaymentMethod } from '../types';
import { formatRupiah } from "../lib/format";

interface PaymentMethodsProps {
  selectedMethod: PaymentMethod;
  onSelect: (method: PaymentMethod) => void;
  splitCount: number;
  onSplitChange: (count: number) => void;
  // DR-17 (F1): null while the backend tax quote is idle/loading/missing/
  // error — the split amount must not be derived from an unverified total.
  total: number | null;
}

// DR-04: these are settlement intents recorded on the unpaid order, not
// collected payment — the actual tender + drawer attribution happen at the
// cashier. Descriptions must read as intent ("di kasir"), never as an
// in-app charge.
const paymentOptions: { id: PaymentMethod; label: string; icon: string; description: string }[] = [
  { id: 'QRIS', label: 'QRIS', icon: '📱', description: 'Bayar via QRIS di kasir' },
  { id: 'E-Wallet', label: 'E-Wallet', icon: '👛', description: 'GoPay, OVO, Dana, dll. di kasir' },
  { id: 'Kartu Kredit', label: 'Kartu Kredit', icon: '💳', description: 'Visa, Mastercard, dll. di kasir' },
  { id: 'Tunai', label: 'Tunai', icon: '💵', description: 'Bayar tunai di kasir' },
  { id: 'Postpaid', label: 'Postpaid', icon: '🧾', description: 'Bayar setelah makan' },
  { id: 'Split Bill', label: 'Split Bill', icon: '✂️', description: 'Bagi tagihan' },
];

const PaymentMethods: React.FC<PaymentMethodsProps> = ({
  selectedMethod,
  onSelect,
  splitCount,
  onSplitChange,
  total,
}) => {
  return (
    <div className="space-y-4">
      <h4 className="font-bold text-sm text-foreground">Pilih Metode Pembayaran</h4>
      <div className="grid grid-cols-2 gap-3">
        {paymentOptions.map((option) => {
          const isSelected = selectedMethod === option.id;
          return (
            <button
              key={option.id}
              onClick={() => onSelect(option.id)}
              className={`p-4 rounded-2xl border-2 text-left transition-all ${
                isSelected
                  ? 'border-primary bg-primary/5 dark:bg-primary/10 shadow-md shadow-primary/10'
                  : 'border-border bg-card hover:border-muted-foreground/40'
              }`}
            >
              <div className="text-2xl mb-2">{option.icon}</div>
              <div className="font-bold text-sm text-foreground">{option.label}</div>
              <div className="text-xs text-muted-foreground mt-1">{option.description}</div>
            </button>
          );
        })}
      </div>
      {selectedMethod === 'Split Bill' && (
        <div className="bg-muted rounded-2xl p-4 space-y-3 border border-border">
          <h5 className="font-bold text-sm text-foreground">Jumlah Pembagi</h5>
          <div className="flex items-center gap-4">
            <button
              onClick={() => onSplitChange(Math.max(2, splitCount - 1))}
              className="w-11 h-11 rounded-full bg-card font-bold text-lg border border-border flex items-center justify-center shadow-sm"
            >
              −
            </button>
            <span className="text-2xl font-bold flex-1 text-center text-foreground">
              {splitCount}
            </span>
            <button
              onClick={() => onSplitChange(splitCount + 1)}
              className="w-11 h-11 rounded-full bg-card font-bold text-lg border border-border flex items-center justify-center shadow-sm"
            >
              +
            </button>
          </div>
          <div className="text-sm text-foreground/80 text-center">
            Setiap orang membayar:{' '}
            <span className="font-bold text-primary">
              {/* DR-17 (F1): never derive a per-person amount from an
                  unverified total — withhold it until the tax quote is
                  valid, exactly like the main checkout total. Whole rupiah
                  only — never render fractional sen. */}
              {total === null ? "…" : formatRupiah(Math.round(total / splitCount))}
            </span>
          </div>
        </div>
      )}
    </div>
  );
};

export default PaymentMethods;
