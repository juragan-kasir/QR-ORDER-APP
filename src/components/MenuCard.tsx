import React, { useRef, useState } from 'react';
import { Star, Plus, Eye, Check } from 'lucide-react';
import type { Product } from '../types';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useCartStore } from '../store/useCartStore';
import ProductQuickPreview from './ProductQuickPreview';
import ProductImageFallback from './ProductImageFallback';
import { hasCustomizationOptions } from '../utils/productCustomization';
import { resolveDisplayPrice } from '../utils/resolveDisplayPrice';
import { transformCloudinaryImage, PRODUCT_IMAGE_WIDTH_SMALL } from '../utils/cloudinaryImage';
import { formatRupiah } from "../lib/format";

interface MenuCardProps {
  product: Product;
}

type AddStatus = 'idle' | 'added' | 'limit';

const MenuCard: React.FC<MenuCardProps> = ({ product }) => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [previewOpen, setPreviewOpen] = useState(false);
  const [addStatus, setAddStatus] = useState<AddStatus>('idle');
  const addStatusTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const addItem = useCartStore((state) => state.addItem);
  const needsCustomization = hasCustomizationOptions(product);

  const href = (path: string) => {
    const sep = path.includes('?') ? '&' : '?';
    return `${path}${sep}table=${searchParams.get('table') || ''}&store=${searchParams.get('store') || ''}&session=${searchParams.get('session') || ''}`;
  };

  const flashStatus = (status: AddStatus) => {
    if (addStatusTimer.current) clearTimeout(addStatusTimer.current);
    setAddStatus(status);
    addStatusTimer.current = setTimeout(() => setAddStatus('idle'), 1400);
  };

  // A product with any size/spiciness/add-on choice must go through the
  // customization flow (product detail page) — quick-adding it here would
  // silently skip those choices. Products with none can still be added in
  // one tap.
  const handleAddToCart = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (needsCustomization) {
      navigate(href(`/product/${product.id}`));
      return;
    }
    flashStatus(addItem(product) ? 'added' : 'limit');
  };

  const openPreview = (e: React.MouseEvent) => {
    e.stopPropagation();
    setPreviewOpen(true);
  };

  const addFromPreview = () => {
    if (needsCustomization) {
      setPreviewOpen(false);
      navigate(href(`/product/${product.id}`));
      return;
    }
    addItem(product);
    setPreviewOpen(false);
  };

  return (
    <div
      onClick={() => navigate(href(`/product/${product.id}`))}
      className="bg-card rounded-3xl shadow-sm dark:shadow-gray-900/30 overflow-hidden tap-scale cursor-pointer border border-border transition-colors"
    >
      <div className="relative">
        {product.image ? (
          <img
            src={transformCloudinaryImage(product.image, PRODUCT_IMAGE_WIDTH_SMALL)}
            alt={product.name}
            className="w-full h-44 object-cover"
            loading="lazy"
          />
        ) : (
          <ProductImageFallback
            name={product.name}
            category={product.category}
            className="w-full h-44"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent" />
        {product.isPromo && (
          <span className="absolute top-3 left-3 bg-accent text-white text-xs font-bold px-3 py-1 rounded-full shadow-sm">
            Promo
          </span>
        )}
        {product.stock <= 5 && product.stock > 0 && (
          <span className="absolute top-3 right-3 bg-destructive text-destructive-foreground text-xs font-bold px-3 py-1 rounded-full shadow-sm">
            Sisa {product.stock}
          </span>
        )}
        {product.stock === 0 && (
          <span className="absolute top-3 right-3 bg-gray-800 text-white text-xs font-bold px-3 py-1 rounded-full shadow-sm">
            Habis
          </span>
        )}
        <button
          type="button"
          onClick={openPreview}
          aria-label="Lihat detail"
          className="absolute bottom-3 right-3 w-9 h-9 rounded-full bg-card border border-border text-foreground/80 flex items-center justify-center shadow-sm hover:bg-card transition-colors"
        >
          <Eye size={16} />
        </button>
      </div>
      <div className="p-4 space-y-2.5">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-bold text-base line-clamp-1 text-foreground">{product.name}</h3>
        </div>
        <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">{product.description}</p>
        {product.reviewsCount > 0 ? (
          <div className="flex items-center gap-1.5 text-accent text-xs font-bold">
            <Star size={12} fill="currentColor" />
            <span>{product.rating}</span>
            <span className="text-muted-foreground font-normal">({product.reviewsCount})</span>
          </div>
        ) : (
          <div className="flex items-center gap-1.5 text-muted-foreground text-xs font-medium">
            <Star size={12} fill="none" />
            <span>0 ulasan</span>
          </div>
        )}
        <div className="flex items-center justify-between pt-1">
          <span className="font-bold text-primary text-lg">
            {formatRupiah(resolveDisplayPrice(product))}
          </span>
          {product.stock > 0 ? (
            <button
              onClick={handleAddToCart}
              aria-label={needsCustomization ? 'Pilih opsi' : 'Tambahkan'}
              className={`p-2.5 rounded-full transition-all shadow-sm ${
                addStatus === 'added'
                  ? 'bg-success text-success-foreground'
                  : addStatus === 'limit'
                    ? 'bg-destructive text-destructive-foreground'
                    : 'bg-primary/10 text-primary hover:bg-primary hover:text-white'
              }`}
            >
              {addStatus === 'added' ? (
                <Check size={18} strokeWidth={2.5} />
              ) : (
                <Plus size={18} strokeWidth={2.5} />
              )}
            </button>
          ) : (
            <span className="text-xs text-muted-foreground font-medium px-3 py-2">
              Stok habis
            </span>
          )}
        </div>
        {addStatus === 'limit' && (
          <p className="text-[11px] text-destructive font-medium -mt-1">
            Jumlah maksimum di keranjang sudah tercapai.
          </p>
        )}
      </div>

      <ProductQuickPreview
        product={product}
        open={previewOpen}
        onClose={() => {
          setPreviewOpen(false);
        }}
        onAdd={addFromPreview}
      />
    </div>
  );
};

export default MenuCard;
