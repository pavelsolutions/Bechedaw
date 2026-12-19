"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useSession } from "@/lib/auth-client";
import { apiRequest } from "@/lib/api-client";

type ToggleResult = { ok: boolean; error?: string };

type WishlistContextValue = {
  ids: Set<string>;
  pendingId: string | null;
  toggle: (listingId: string) => Promise<ToggleResult>;
  refresh: () => Promise<void>;
};

const WishlistContext = createContext<WishlistContextValue | null>(null);

export function WishlistProvider({ children }: { children: ReactNode }) {
  const { data: session } = useSession();
  const userId = session?.user?.id ?? null;
  const [ids, setIds] = useState<Set<string>>(new Set());
  const [pendingId, setPendingId] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!userId) {
      setIds(new Set());
      return;
    }
    try {
      const response = await apiRequest("/wishlist");
      if (!response.ok) return;
      const result = await response.json();
      const items = Array.isArray(result.data) ? result.data : [];
      setIds(
        new Set(
          items
            .map((item: { _id?: unknown }) => (item._id ? String(item._id) : ""))
            .filter(Boolean),
        ),
      );
    } catch {
      // Keep the current local state if the wishlist cannot be loaded.
    }
  }, [userId]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const toggle = useCallback(
    async (listingId: string): Promise<ToggleResult> => {
      if (!userId) {
        return { ok: false, error: "Please log in to save a listing." };
      }
      setPendingId(listingId);
      const isSaved = ids.has(listingId);
      try {
        const response = await apiRequest(`/wishlist/${listingId}`, {
          method: isSaved ? "DELETE" : "PUT",
        });
        const result = await response.json().catch(() => null);
        if (!response.ok) {
          return {
            ok: false,
            error: result?.error?.message || "Could not update your wishlist.",
          };
        }
        setIds((current) => {
          const next = new Set(current);
          if (isSaved) next.delete(listingId);
          else next.add(listingId);
          return next;
        });
        return { ok: true };
      } catch {
        return { ok: false, error: "Could not update your wishlist." };
      } finally {
        setPendingId(null);
      }
    },
    [ids, userId],
  );

  const value = useMemo(
    () => ({ ids, pendingId, toggle, refresh }),
    [ids, pendingId, toggle, refresh],
  );

  return (
    <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>
  );
}

export function useWishlist(): WishlistContextValue {
  const context = useContext(WishlistContext);
  if (!context) {
    throw new Error("useWishlist must be used inside WishlistProvider");
  }
  return context;
}
