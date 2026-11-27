"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { Heart, Minus, Plus, ShoppingCart } from "lucide-react";
import { useState } from "react";

import { ProductSerializer } from "@/lib/types/api";
import { useCartStore } from "@/lib/stores/cartStore";
import { useAuthStore } from "@/lib/stores/authStore";
import { useWishlistStore } from "@/lib/stores/wishlistStore";
import { formatCurrency } from "@/lib/utils/formatCurrency";

interface ProductCardProps {
  product: ProductSerializer;
}

export default function ProductCard({ product }: ProductCardProps) {
  const router = useRouter();

  const { cart, addItem, increaseQuantity, decreaseQuantity } = useCartStore();

  const { token } = useAuthStore();

  const {
    isWishlisted,
    toggleWishlist,
    isInitialized: wishlistInitialized,
    isLoading: wishlistLoading,
  } = useWishlistStore();

  const [isCartLoading, setIsCartLoading] = useState(false);
  const [isWishlistLoading, setIsWishlistLoading] = useState(false);

  const cartItem = cart?.items?.find((item) => item.product?.id === product.id);

  const quantity = cartItem?.quantity ?? 0;

  /*
   * Don't render a false "not wishlisted" state while the wishlist
   * is still being loaded after a page refresh.
   */
  const wishlisted = wishlistInitialized && isWishlisted(product.id);

  const isDiscounted =
    product.discount_percentage > 0 && !!product.original_price;

  const isSoldOut = product.stock <= 0;

  const isLowStock = product.stock > 0 && product.stock <= 5;

  const handleAddToCart = async () => {
    if (!token) {
      router.push("/auth/login");
      return;
    }

    if (product.id === undefined || isCartLoading || isSoldOut) {
      return;
    }

    try {
      setIsCartLoading(true);

      await addItem(product.id, 1);
    } finally {
      setIsCartLoading(false);
    }
  };

  const handleIncrease = async () => {
    if (!cartItem?.id || isCartLoading || quantity >= product.stock) {
      return;
    }

    try {
      setIsCartLoading(true);

      await increaseQuantity(cartItem.id);
    } finally {
      setIsCartLoading(false);
    }
  };

  const handleDecrease = async () => {
    if (!cartItem?.id || isCartLoading) {
      return;
    }

    try {
      setIsCartLoading(true);

      await decreaseQuantity(cartItem.id);
    } finally {
      setIsCartLoading(false);
    }
  };

  const handleWishlist = async () => {
    if (!token) {
      router.push("/auth/login");
      return;
    }

    if (
      product.id === undefined ||
      isWishlistLoading ||
      wishlistLoading ||
      !wishlistInitialized
    ) {
      return;
    }

    try {
      setIsWishlistLoading(true);

      await toggleWishlist(product.id);
    } finally {
      setIsWishlistLoading(false);
    }
  };

  return (
    <article
      className={[
        "group relative flex min-w-0 flex-col overflow-hidden",
        "rounded-lg border border-gray-200 bg-white",
        "transition-all duration-200",
        "hover:-translate-y-0.5 hover:border-gray-300 hover:shadow-md",
        isSoldOut ? "cursor-not-allowed" : "",
      ].join(" ")}
    >
      {/* =========================================================
          IMAGE
      ========================================================= */}
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-gray-50">
        <Link
          href={`/products/${product.id}`}
          className="relative block h-full w-full"
        >
          {product.image ? (
            <Image
              src={product.image}
              alt={product.name}
              fill
              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, (max-width: 1280px) 25vw, 20vw"
              className={[
                "object-cover",
                "transition-transform duration-500",
                "group-hover:scale-[1.04]",
                isSoldOut ? "grayscale-[30%]" : "",
              ].join(" ")}
            />
          ) : (
            <div className="flex h-full items-center justify-center text-xs text-gray-400">
              No image available
            </div>
          )}
        </Link>

        {/* DISCOUNT */}
        {isDiscounted && !isSoldOut && (
          <span className="absolute left-2.5 top-2.5 rounded bg-[#13315c] px-2 py-1 text-[10px] font-bold text-white shadow-sm">
            -{product.discount_percentage}%
          </span>
        )}

        {/* WISHLIST */}
        <button
          type="button"
          onClick={handleWishlist}
          disabled={
            isWishlistLoading || wishlistLoading || !wishlistInitialized
          }
          aria-label={wishlisted ? "Remove from wishlist" : "Add to wishlist"}
          className={[
            "absolute right-2.5 top-2.5",
            "flex h-8 w-8 items-center justify-center",
            "rounded-full border border-gray-100",
            "bg-white/95 shadow-sm",
            "transition-all duration-200",
            "hover:scale-105 hover:shadow",
            "active:scale-95",
            "disabled:cursor-not-allowed disabled:opacity-60",
          ].join(" ")}
        >
          {wishlistLoading || !wishlistInitialized ? (
            <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-gray-300 border-t-[#13315c]" />
          ) : (
            <Heart
              size={16}
              strokeWidth={2}
              className={
                wishlisted ? "fill-red-500 text-red-500" : "text-gray-600"
              }
            />
          )}
        </button>

        {/* SOLD OUT */}
        {isSoldOut && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/30">
            <span className="rounded-md bg-white px-3 py-1.5 text-xs font-bold text-gray-800 shadow-sm">
              Sold out
            </span>
          </div>
        )}
      </div>

      {/* =========================================================
          CONTENT
      ========================================================= */}
      <div className="flex flex-1 flex-col p-3">
        {/* CATEGORY */}
        <p className="mb-1.5 truncate text-[10px] font-semibold uppercase tracking-[0.06em] text-gray-400">
          {product.category?.name || "Uncategorized"}
        </p>

        {/* NAME */}
        <Link href={`/products/${product.id}`} className="block">
          <h3 className="line-clamp-2 min-h-[40px] text-sm font-medium leading-5 text-gray-900 transition-colors duration-200 group-hover:text-[#13315c]">
            {product.name}
          </h3>
        </Link>

        {/* PRICE */}
        <div className="mt-3 flex min-h-[24px] items-center gap-2">
          <span className="text-sm font-bold text-[#13315c]">
            {formatCurrency(product.price)}
          </span>

          {isDiscounted && (
            <span className="text-[11px] text-gray-400 line-through">
              {formatCurrency(product.original_price || 0)}
            </span>
          )}
        </div>

        {/* STOCK */}
        <div className="mt-1.5 min-h-[18px]">
          {isSoldOut ? (
            <span className="text-[11px] font-medium text-gray-400">
              Currently unavailable
            </span>
          ) : isLowStock ? (
            <span className="text-[11px] font-semibold text-amber-600">
              Only {product.stock} left
            </span>
          ) : (
            <span className="text-[11px] font-medium text-gray-500">
              In stock
            </span>
          )}
        </div>

        {/* =========================================================
            CART ACTION
        ========================================================= */}
        <div className="mt-3">
          {!isSoldOut ? (
            quantity > 0 ? (
              <div
                className={[
                  "flex h-9 items-center overflow-hidden rounded-md",
                  "border border-gray-200 bg-gray-50",
                  isCartLoading ? "opacity-60" : "",
                ].join(" ")}
              >
                {/* DECREASE */}
                <button
                  type="button"
                  onClick={handleDecrease}
                  disabled={isCartLoading}
                  aria-label="Decrease quantity"
                  className={[
                    "flex h-full w-10 items-center justify-center",
                    "text-gray-600",
                    "transition-colors",
                    "hover:bg-gray-100",
                    "disabled:cursor-not-allowed",
                  ].join(" ")}
                >
                  <Minus size={14} />
                </button>

                {/* QUANTITY */}
                <span className="flex-1 text-center text-sm font-semibold text-gray-900">
                  {quantity}
                </span>

                {/* INCREASE */}
                <button
                  type="button"
                  onClick={handleIncrease}
                  disabled={isCartLoading || quantity >= product.stock}
                  aria-label="Increase quantity"
                  className={[
                    "flex h-full w-10 items-center justify-center",
                    "text-gray-600",
                    "transition-colors",
                    "hover:bg-gray-100",
                    "disabled:cursor-not-allowed",
                    "disabled:text-gray-300",
                  ].join(" ")}
                >
                  <Plus size={14} />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={handleAddToCart}
                disabled={isCartLoading}
                className={[
                  "flex h-9 w-full items-center justify-center gap-2",
                  "rounded-md bg-[#13315c]",
                  "text-xs font-semibold text-white",
                  "transition-all duration-200",
                  "hover:bg-[#0f274a]",
                  "active:scale-[0.98]",
                  "disabled:cursor-not-allowed",
                  "disabled:opacity-70",
                ].join(" ")}
              >
                {isCartLoading ? (
                  <>
                    <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                    Adding...
                  </>
                ) : (
                  <>
                    <ShoppingCart size={14} />
                    Add to cart
                  </>
                )}
              </button>
            )
          ) : (
            <div className="flex h-9 items-center justify-center rounded-md bg-gray-100 text-xs font-semibold text-gray-400">
              Sold out
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
