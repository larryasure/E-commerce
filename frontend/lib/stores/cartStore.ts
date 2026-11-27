import { create } from "zustand";
import { CartSerializer } from "@/lib/types";
import { useAuthStore } from "./authStore";
import { axiosInstance } from "../api/client";

interface CartStore {
  cart: CartSerializer | null;
  isLoading: boolean;
  isSyncing: boolean;

  fetchCart: () => Promise<void>;
  addItem: (productId: number, quantity: number) => Promise<void>;
  removeItem: (itemId: number) => Promise<void>;
  increaseQuantity: (itemId: number) => Promise<void>;
  decreaseQuantity: (itemId: number) => Promise<void>;
  clearCart: () => Promise<void>;
}

/*
 * Keeps product information from the current cart when the backend
 * returns an incomplete product object after a cart mutation.
 *
 * This is particularly important for:
 * - product image
 * - product name
 * - product category
 * - product price
 */
function mergeCart(
  previousCart: CartSerializer | null,
  incomingCart: CartSerializer,
): CartSerializer {
  if (!previousCart) {
    return incomingCart;
  }

  const previousItems = previousCart.items ?? [];
  const incomingItems = incomingCart.items ?? [];

  const previousItemsById = new Map(
    previousItems.map((item) => [item.id, item]),
  );

  const mergedItems = incomingItems.map((incomingItem) => {
    const previousItem = previousItemsById.get(incomingItem.id);

    if (!previousItem) {
      return incomingItem;
    }

    /*
     * Keep the previous product object when the backend sends
     * an incomplete product representation.
     */
    const previousProduct = previousItem.product;
    const incomingProduct = incomingItem.product;

    if (!incomingProduct && previousProduct) {
      return {
        ...incomingItem,
        product: previousProduct,
      };
    }

    if (incomingProduct && previousProduct) {
      return {
        ...incomingItem,
        product: {
          ...previousProduct,
          ...incomingProduct,

          /*
           * If the new response doesn't contain an image,
           * preserve the image we already have.
           */
          image: incomingProduct.image || previousProduct.image || undefined,
        },
      };
    }

    return incomingItem;
  });

  return {
    ...incomingCart,
    items: mergedItems,
  };
}

export const useCartStore = create<CartStore>((set, get) => ({
  cart: null,
  isLoading: false,
  isSyncing: false,


  fetchCart: async () => {
    const token = useAuthStore.getState().token;

    if (!token) {
      set({
        cart: null,
        isLoading: false,
      });

      return;
    }

    set({ isLoading: true });

    try {
      const response = await axiosInstance.get<CartSerializer>("/cart/");

      set({
        cart: response.data,
        isLoading: false,
      });
    } catch (error) {
      set({ isLoading: false });
      throw error;
    }
  },


  addItem: async (productId: number, quantity: number) => {
    const token = useAuthStore.getState().token;

    if (!token) {
      return;
    }

    const previousCart = get().cart;

    set({
      isSyncing: true,
    });

    try {
      const response = await axiosInstance.post<CartSerializer>("/cart/add/", {
        product_id: productId,
        quantity,
      });

      const mergedCart = mergeCart(previousCart, response.data);

      set({
        cart: mergedCart,
        isSyncing: false,
      });
    } catch (error) {
      set({
        isSyncing: false,
      });

      throw error;
    }
  },


  removeItem: async (itemId: number) => {
    const token = useAuthStore.getState().token;

    if (!token) {
      return;
    }

    const previousCart = get().cart;

    if (!previousCart) {
      return;
    }


    set({
      cart: {
        ...previousCart,
        items: (previousCart.items ?? []).filter((item) => item.id !== itemId),
      },
      isSyncing: true,
    });

    try {
      const response = await axiosInstance.delete(`/cart/${itemId}/remove/`);

      if (response.data) {
        const mergedCart = mergeCart(previousCart, response.data);

        set({
          cart: mergedCart,
          isSyncing: false,
        });
      } else {
        set({
          isSyncing: false,
        });
      }
    } catch (error) {
      /*
       * Restore the previous cart if the request fails.
       */
      set({
        cart: previousCart,
        isSyncing: false,
      });

      throw error;
    }
  },

  /*
   * Increase quantity.
   */
  increaseQuantity: async (itemId: number) => {
    const token = useAuthStore.getState().token;

    if (!token) {
      return;
    }

    const previousCart = get().cart;

    if (!previousCart) {
      return;
    }

    /*
     * Optimistically update quantity.
     */
    const optimisticCart: CartSerializer = {
      ...previousCart,
      items: (previousCart.items ?? []).map((item) =>
        item.id === itemId
          ? {
              ...item,
              quantity: (item.quantity ?? 0) + 1,
            }
          : item,
      ),
    };

    set({
      cart: optimisticCart,
      isSyncing: true,
    });

    try {
      const response = await axiosInstance.patch<CartSerializer>(
        `/cart/${itemId}/increase/`,
        {
          quantity: 1,
        },
      );

      /*
       * Merge instead of replacing.
       *
       * This prevents product.image from disappearing.
       */
      const mergedCart = mergeCart(optimisticCart, response.data);

      set({
        cart: mergedCart,
        isSyncing: false,
      });
    } catch (error) {
      set({
        cart: previousCart,
        isSyncing: false,
      });

      throw error;
    }
  },

  /*
   * Decrease quantity.
   */
  decreaseQuantity: async (itemId: number) => {
    const token = useAuthStore.getState().token;

    if (!token) {
      return;
    }

    const previousCart = get().cart;

    if (!previousCart) {
      return;
    }

    const targetItem = (previousCart.items ?? []).find(
      (item) => item.id === itemId,
    );

    if (!targetItem) {
      return;
    }

    const currentQuantity = targetItem.quantity ?? 1;

    /*
     * If quantity is already 1, decreasing means removing it.
     */
    if (currentQuantity <= 1) {
      await get().removeItem(itemId);
      return;
    }

    /*
     * Optimistic update.
     */
    const optimisticCart: CartSerializer = {
      ...previousCart,
      items: (previousCart.items ?? []).map((item) =>
        item.id === itemId
          ? {
              ...item,
              quantity: currentQuantity - 1,
            }
          : item,
      ),
    };

    set({
      cart: optimisticCart,
      isSyncing: true,
    });

    try {
      const response = await axiosInstance.patch<CartSerializer>(
        `/cart/${itemId}/decrease/`,
        {
          quantity: 1,
        },
      );

      const mergedCart = mergeCart(optimisticCart, response.data);

      set({
        cart: mergedCart,
        isSyncing: false,
      });
    } catch (error) {
      set({
        cart: previousCart,
        isSyncing: false,
      });

      throw error;
    }
  },

  /*
   * Clear cart.
   */
  clearCart: async () => {
    const token = useAuthStore.getState().token;

    if (!token) {
      return;
    }

    const previousCart = get().cart;

    set({
      cart: null,
      isSyncing: true,
    });

    try {
      await axiosInstance.delete("/cart/clear/");

      set({
        cart: null,
        isSyncing: false,
      });
    } catch (error) {
      set({
        cart: previousCart,
        isSyncing: false,
      });

      throw error;
    }
  },
}));
