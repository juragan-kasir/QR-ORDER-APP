import React, { useState } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import { useCartStore } from "../store/useCartStore";
import { Package, X, Plus } from "lucide-react";
import type { Bundle } from "../types";
import { bundleToCartProduct } from "../utils/bundleToProduct";
import { useDialogA11y } from "../hooks/useDialogA11y";
import ProductImageFallback from "./ProductImageFallback";
import { formatRupiah } from "../lib/format";

interface BundleCardProps {
  bundle: Bundle;
}

const BundleCard: React.FC<BundleCardProps> = ({ bundle }) => {
  const [detailOpen, setDetailOpen] = useState(false);
  const addItem = useCartStore((state) => state.addItem);
  const titleId = React.useId();
  const closeDetail = () => setDetailOpen(false);
  const panelRef = useDialogA11y<HTMLDivElement>(detailOpen, closeDetail);

  const firstItemImage = bundle.image || bundle.items[0]?.productImage || null;

  const handleAddToCart = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    addItem(bundleToCartProduct(bundle));
    setDetailOpen(false);
  };

  return (
    <>
      <div
        onClick={() => setDetailOpen(true)}
        className="bg-card rounded-3xl shadow-sm dark:shadow-gray-900/30 overflow-hidden tap-scale cursor-pointer border border-border transition-colors"
      >
        <div className="relative">
          {firstItemImage ? (
            <img
              src={firstItemImage}
              alt={bundle.name}
              className="w-full h-44 object-cover"
              loading="lazy"
            />
          ) : (
            <ProductImageFallback
              name={bundle.name}
              category="Special"
              className="w-full h-44"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent" />
          <span className="absolute top-3 left-3 bg-accent text-white text-xs font-bold px-3 py-1 rounded-full shadow-sm">
            Bundle
          </span>
          {bundle.discountAmount > 0 && (
            <span className="absolute top-3 right-3 bg-destructive text-destructive-foreground text-xs font-bold px-3 py-1 rounded-full shadow-sm">
              Hemat {formatRupiah(bundle.discountAmount)}
            </span>
          )}
          {!bundle.isAvailable && (
            <span className="absolute top-3 right-3 bg-gray-800 text-white text-xs font-bold px-3 py-1 rounded-full shadow-sm">
              Tidak Tersedia
            </span>
          )}
        </div>
        <div className="p-4 space-y-2.5">
          <div className="flex items-start justify-between gap-2">
            <h3 className="font-bold text-base line-clamp-1 text-foreground">
              {bundle.name}
            </h3>
          </div>
          <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
            {bundle.description}
          </p>

          {/* Item list */}
          <div className="space-y-1">
            {bundle.items.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between text-xs text-muted-foreground"
              >
                <span className="flex items-center gap-1">
                  <Package size={10} />
                  {item.productName} x{item.quantity}
                </span>
                <span>
                  {formatRupiah(item.unitPrice)}
                </span>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between pt-1">
            <div className="flex items-center gap-2">
              <span className="font-bold text-primary text-lg">
                {formatRupiah(bundle.bundlePrice)}
              </span>
              {bundle.originalPrice > bundle.bundlePrice && (
                <span className="text-xs text-muted-foreground line-through">
                  {formatRupiah(bundle.originalPrice)}
                </span>
              )}
            </div>
            {bundle.isAvailable ? (
              <button
                onClick={(e) => handleAddToCart(e)}
                aria-label="Tambahkan"
                className="bg-primary/10 text-primary p-2.5 rounded-full hover:bg-primary hover:text-white transition-all shadow-sm"
              >
                <Package size={18} strokeWidth={2.5} />
              </button>
            ) : (
              <span className="text-xs text-muted-foreground font-medium px-3 py-2">
                Tidak tersedia
              </span>
            )}
          </div>
        </div>
      </div>

      {typeof document !== "undefined" &&
        createPortal(
          <AnimatePresence>
            {detailOpen && (
              <motion.div
                key="bundle-preview-backdrop"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setDetailOpen(false)}
                className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 p-0 sm:p-6"
              >
                <motion.div
                  key="bundle-preview-panel"
                  initial={{ opacity: 0, y: 40 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 40 }}
                  transition={{ type: "spring", damping: 26, stiffness: 300 }}
                  onClick={(e) => e.stopPropagation()}
                  ref={panelRef}
                  role="dialog"
                  aria-modal="true"
                  aria-labelledby={titleId}
                  tabIndex={-1}
                  className="w-full max-w-lg max-h-[92vh] overflow-y-auto bg-card rounded-t-3xl sm:rounded-3xl shadow-2xl outline-none"
                >
                  <div className="relative">
                    {firstItemImage ? (
                      <img
                        src={firstItemImage}
                        alt={bundle.name}
                        className="w-full h-56 sm:h-64 object-cover"
                      />
                    ) : (
                      <ProductImageFallback
                        name={bundle.name}
                        category="Special"
                        size="lg"
                        className="w-full h-56 sm:h-64"
                      />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" />
                    <span className="absolute top-3 left-3 bg-accent text-white text-xs font-bold px-3 py-1 rounded-full shadow-sm">
                      Bundle Spesial
                    </span>
                    <button
                      type="button"
                      onClick={() => setDetailOpen(false)}
                      aria-label="Tutup detail bundle"
                      className="absolute top-3 right-3 w-9 h-9 rounded-full bg-card flex items-center justify-center text-foreground/80 shadow-sm hover:bg-card transition-colors"
                    >
                      <X size={18} />
                    </button>
                  </div>

                  <div className="p-5 space-y-4">
                    <div>
                      <h2
                        id={titleId}
                        className="text-2xl font-display font-bold text-foreground"
                      >
                        {bundle.name}
                      </h2>
                      {bundle.description && (
                        <p className="text-sm text-foreground/80 leading-relaxed mt-2">
                          {bundle.description}
                        </p>
                      )}
                    </div>

                    <div>
                      <h4 className="text-sm font-bold text-foreground mb-3 flex items-center gap-1.5">
                        <Package size={16} className="text-primary" />
                        Isi Paket Bundle ({bundle.items.length} item)
                      </h4>
                      <div className="space-y-2.5">
                        {bundle.items.map((item) => (
                          <div
                            key={item.id}
                            className="flex items-center justify-between p-3 rounded-2xl bg-muted border border-border"
                          >
                            <div className="flex items-center gap-3">
                              {item.productImage && (
                                <img
                                  src={item.productImage}
                                  alt={item.productName}
                                  className="w-11 h-11 rounded-xl object-cover"
                                />
                              )}
                              <div>
                                <p className="font-semibold text-sm text-foreground">
                                  {item.productName}
                                </p>
                                <p className="text-xs text-muted-foreground">
                                  Qty: {item.quantity}
                                </p>
                              </div>
                            </div>
                            <span className="font-bold text-sm text-foreground">
                              {formatRupiah(item.unitPrice)}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="pt-4 border-t border-border flex items-center justify-between gap-3">
                      <div>
                        <p className="text-xs text-muted-foreground">
                          Harga Paket
                        </p>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-2xl text-primary">
                            {formatRupiah(bundle.bundlePrice)}
                          </span>
                          {bundle.originalPrice > bundle.bundlePrice && (
                            <span className="text-xs text-muted-foreground line-through">
                              {formatRupiah(bundle.originalPrice)}
                            </span>
                          )}
                        </div>
                      </div>
                      {bundle.isAvailable ? (
                        <button
                          type="button"
                          onClick={() => handleAddToCart()}
                          className="bg-primary text-white px-5 py-3 rounded-2xl font-bold text-sm flex items-center gap-2 shadow-lg shadow-primary/20 hover:opacity-90 active:scale-95 transition-all"
                        >
                          <Plus size={18} strokeWidth={2.5} />
                          Tambah ke Keranjang
                        </button>
                      ) : (
                        <span className="text-sm text-muted-foreground font-medium px-3 py-2">
                          Tidak tersedia
                        </span>
                      )}
                    </div>
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body,
        )}
    </>
  );
};

export default BundleCard;
