"use client";

import { useEffect } from "react";

import { useAuthStore } from "@/lib/stores/authStore";
import { useWishlistStore } from "@/lib/stores/wishlistStore";

export default function WishlistInitializer() {
  const { token } = useAuthStore();

  const {
    fetchWishlist,
    isInitialized,
  } = useWishlistStore();

  useEffect(() => {
    if (!token) {
      return;
    }

    if (!isInitialized) {
      fetchWishlist();
    }
  }, [token, isInitialized, fetchWishlist]);

  return null;
}