"use client";

import { Swiper, SwiperSlide } from "swiper/react";
import "swiper/css";
import "swiper/css/navigation";

import { Autoplay, Navigation } from "swiper/modules";
import { formatCurrency } from "@/lib/utils/formatCurrency";
import Link from "next/link";
import Image from "next/image";
import { Heart, Minus, Plus, ShoppingCart } from "lucide-react";

import { ProductSerializer } from "@/lib/types/api";
import { useCartStore } from "@/lib/stores/cartStore";
import { useAuthStore } from "@/lib/stores/authStore";
import { useWishlistStore } from "@/lib/stores/wishlistStore";
import { useRouter } from "next/navigation";

type FeaturedProductsProps = {
  featuredProducts?: ProductSerializer[];
};

export default function FeaturedProducts({
  featuredProducts = [],
}: FeaturedProductsProps) {
  const { cart, addItem, increaseQuantity, decreaseQuantity } = useCartStore();

  const { token } = useAuthStore();
  const router = useRouter();

  const { isWishlisted, toggleWishlist } = useWishlistStore();

  const handleAddToCart = async (productId: number) => {
    if (!token) {
      router.push("/auth/login");

      return;
    }

    await addItem(productId, 1);
  };

  const handleWishlist = async (productId: number) => {
    if (!token) {
      router.push("/auth/login");
      return;
    }

    await toggleWishlist(productId);
  };

  return (
    <div className="mx-auto max-w-7xl sm:px-6 lg:px-8">
      {/* Header */}
      <div className="mb-8 flex items-end justify-between">
        <Link
          href="/products"
          className="group hidden items-center gap-1 text-sm font-semibold text-[#155daf] sm:inline-flex"
        >
          View all products
          <span className="transition-transform duration-200 group-hover:translate-x-1">
            →
          </span>
        </Link>
      </div>

      {featuredProducts.length === 0 ? (
        <div className="rounded-lg border border-gray-200 bg-white px-6 py-12 text-center">
          <p className="text-sm text-gray-500">
            No featured products available.
          </p>
        </div>
      ) : (
        <div className="pb-10">
          <Swiper
            modules={[Autoplay, Navigation]}
            navigation
            autoplay={{
              delay: 3500,
              disableOnInteraction: false,
              pauseOnMouseEnter: true,
            }}
            loop={featuredProducts.length > 5}
            spaceBetween={16}
            breakpoints={{
              0: {
                slidesPerView: 1.2,
              },
              480: {
                slidesPerView: 2,
              },
              768: {
                slidesPerView: 3,
              },
              1024: {
                slidesPerView: 4,
              },
              1280: {
                slidesPerView: 5,
              },
            }}
            speed={600}
            grabCursor
            className="featured-swiper"
          >
            {featuredProducts.map((product) => {
              if (product.id === undefined) return null;

              const cartItem = cart?.items?.find(
                (item) => item.product?.id === product.id,
              );

              const quantity = cartItem?.quantity ?? 0;

              const wishlisted = isWishlisted(product.id);

              const isSoldOut = product.stock === 0;

              return (
                <SwiperSlide key={product.id}>
                  <article className="group flex h-full min-h-[390px] flex-col overflow-hidden rounded-lg border border-gray-200 bg-white transition-shadow duration-200 hover:shadow-md">
                    {/* Image */}
                    <div className="relative aspect-square w-full overflow-hidden bg-gray-50">
                      <Link
                        href={`/products/${product.id}`}
                        className="relative block h-full w-full"
                      >
                        {product.image ? (
                          <Image
                            src={product.image}
                            alt={product.name}
                            fill
                            sizes="(max-width: 479px) 80vw, (max-width: 767px) 50vw, (max-width: 1023px) 33vw, (max-width: 1279px) 25vw, 20vw"
                            className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                          />
                        ) : (
                          <div className="flex h-full items-center justify-center text-xs text-gray-400">
                            No image
                          </div>
                        )}
                      </Link>

                      {product.is_new && (
                        <span className="absolute left-2 top-2 rounded bg-[#13315c] px-2 py-1 text-[10px] font-semibold text-white">
                          New
                        </span>
                      )}

                      <button
                        type="button"
                        onClick={() => handleWishlist(product.id)}
                        aria-label={
                          wishlisted
                            ? "Remove from wishlist"
                            : "Add to wishlist"
                        }
                        className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-full bg-white/95 text-gray-600 shadow-sm transition hover:text-red-500"
                      >
                        <Heart
                          size={16}
                          strokeWidth={2}
                          className={
                            wishlisted ? "fill-red-500 text-red-500" : ""
                          }
                        />
                      </button>

                      {isSoldOut && (
                        <div className="absolute inset-0 flex items-center justify-center bg-black/30">
                          <span className="rounded bg-white px-3 py-1 text-xs font-semibold text-gray-800">
                            Sold out
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Content */}
                    <div className="flex flex-1 flex-col p-3">
                      <Link href={`/products/${product.id}`}>
                        <h3 className="line-clamp-2 text-sm font-semibold text-gray-900 transition-colors hover:text-[#155daf]">
                          {product.name}
                        </h3>
                      </Link>

                      <p className="mt-1 text-[10px] font-medium uppercase tracking-wide text-gray-400">
                        {product.category?.name || "Uncategorized"}
                      </p>

                      <div className="mt-1">
                        <span className="text-base font-bold text-[#13315c]">
                          {formatCurrency(product.price)}
                        </span>
                      </div>

                      <div className="mt-auto pt-4  md:opacity-0 md:hover:opacity-100 transition-all duration-300 hover:z-20">
                        {!isSoldOut ? (
                          quantity > 0 ? (
                            <div className="flex h-9 items-center justify-between overflow-hidden rounded-md border border-gray-200 bg-gray-50 ">
                              <button
                                type="button"
                                onClick={() => {
                                  if (cartItem?.id !== undefined) {
                                    decreaseQuantity(cartItem.id);
                                  }
                                }}
                                className="flex h-full w-10 items-center justify-center text-gray-600 transition hover:bg-gray-100"
                                aria-label="Decrease quantity"
                              >
                                <Minus size={15} />
                              </button>

                              <span className="text-sm font-semibold text-gray-800">
                                {quantity}
                              </span>

                              <button
                                type="button"
                                onClick={() => {
                                  if (cartItem?.id !== undefined) {
                                    increaseQuantity(cartItem.id);
                                  }
                                }}
                                className="flex h-full w-10 items-center justify-center text-gray-600 transition hover:bg-gray-100"
                                aria-label="Increase quantity"
                              >
                                <Plus size={15} />
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleAddToCart(product.id)}
                              className="flex h-9 w-full items-center justify-center gap-2 rounded-md bg-[#155daf] px-3 text-sm font-semibold text-white transition hover:bg-[#13315c] active:scale-[0.98]"
                            >
                              <ShoppingCart size={15} />
                              Add to cart
                            </button>
                          )
                        ) : (
                          <div className="flex h-9 items-center justify-center rounded-md bg-gray-100 text-xs font-semibold text-gray-500">
                            Sold out
                          </div>
                        )}
                      </div>
                    </div>
                  </article>
                </SwiperSlide>
              );
            })}
          </Swiper>
        </div>
      )}
    </div>
  );
}
