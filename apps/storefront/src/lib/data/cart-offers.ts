"use server"

import { sdk } from "@lib/config"

/** A coupon listed on the dashboard's Cart Offers page. */
export type AdvertisedCoupon = {
  code: string
  title: string
  description: string
  freeShipping: boolean
  /** Whole rupees the items must come to before discounts, or null. */
  minSpend: number | null
}

export type CartOffers = {
  announcement: string | null
  milestones: { amount: number; label: string; kind: "shipping" | "gift" }[]
  coupons: AdvertisedCoupon[]
}

const EMPTY: CartOffers = { announcement: null, milestones: [], coupons: [] }

/**
 * The offers set on the Cart Offers page. The backend only returns coupons a
 * shopper can use right now, so expired or switched-off codes never show.
 *
 * Kept for a minute: the list changes when someone saves the page, not per
 * shopper. A failed read shows no offers rather than breaking the cart.
 */
export async function getCartOffers(): Promise<CartOffers> {
  return sdk.client
    .fetch<Partial<CartOffers>>(`/store/cart-offers`, {
      method: "GET",
      next: { revalidate: 60 },
      cache: "force-cache",
    })
    .then((d) => ({
      announcement: d.announcement ?? null,
      milestones: d.milestones ?? [],
      coupons: (d.coupons ?? []).map((c) => ({
        ...c,
        description: c.description ?? "",
        freeShipping: c.freeShipping === true,
        minSpend: typeof c.minSpend === "number" ? c.minSpend : null,
      })),
    }))
    .catch(() => EMPTY)
}
