import { updateCartPromotionsWorkflow } from "@medusajs/medusa/core-flows"
import { StepResponse } from "@medusajs/framework/workflows-sdk"
import { couponCodesContext } from "../../lib/cart-offers"

/**
 * Tells the Promotion module which "free shipping too" coupons are applying
 * to the cart, so the automatic COUPON-FREE-SHIPPING promotion can match on
 * them. This workflow runs whenever a cart's promotions are worked out: a code
 * added or removed, and every cart refresh (items, address, shipping method).
 */
updateCartPromotionsWorkflow.hooks.setPromotionContext(
  async ({ cart, action, promo_codes }, { container }) => {
    const context = await couponCodesContext(
      container,
      cart as Parameters<typeof couponCodesContext>[1],
      String(action),
      (promo_codes ?? []) as string[]
    )
    return new StepResponse(context)
  }
)
