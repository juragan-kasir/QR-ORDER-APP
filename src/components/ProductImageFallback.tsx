import React from "react";
import { categoryIcon } from "../utils/categoryIcons";

type FallbackSize = "sm" | "md" | "lg";

interface ProductImageFallbackProps {
  name: string;
  category?: string | null;
  size?: FallbackSize;
  className?: string;
}

const SIZE_CLASSES: Record<FallbackSize, { icon: string; initial: string }> = {
  sm: { icon: "text-2xl", initial: "text-base" },
  md: { icon: "text-5xl", initial: "text-3xl" },
  lg: { icon: "text-7xl", initial: "text-4xl" },
};

const ProductImageFallback: React.FC<ProductImageFallbackProps> = ({
  name,
  category,
  size = "md",
  className = "",
}) => {
  const initial = name.trim().charAt(0).toUpperCase() || "?";
  const sizes = SIZE_CLASSES[size];

  return (
    <div
      data-testid="product-image-fallback"
      aria-hidden="true"
      className={`relative flex items-center justify-center overflow-hidden bg-muted select-none ${className}`}
    >
      <span
        className={`absolute leading-none opacity-20 ${sizes.icon}`}
      >
        {categoryIcon(category)}
      </span>
      <span
        className={`relative font-display font-bold leading-none text-muted-foreground ${sizes.initial}`}
      >
        {initial}
      </span>
    </div>
  );
};

export default ProductImageFallback;
