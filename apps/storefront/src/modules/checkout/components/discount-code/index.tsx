"use client"

import { Badge, Button, Heading, Input, Label, Text } from "@modules/common/components/ui"
import React from "react"

import { applyPromotions } from "@lib/data/cart"
import { getCartOffers, type AdvertisedCoupon } from "@lib/data/cart-offers"
import { convertToLocale } from "@lib/util/money"
import { HttpTypes } from "@medusajs/types"
import Trash from "@modules/common/icons/trash"
import ErrorMessage from "../error-message"
import { SubmitButton } from "../submit-button"

type DiscountCodeProps = {
  cart: HttpTypes.StoreCart
}

/**
 * The automatic promotion behind a coupon's "Also free shipping" tick (see
 * the backend's lib/cart-offers.ts). Shown as "Free delivery", not by code.
 */
const COUPON_FREE_SHIPPING_CODE = "COUPON-FREE-SHIPPING"

const rupees = (amount: number, currency_code: string) =>
  convertToLocale({ amount, currency_code })

const DiscountCode: React.FC<DiscountCodeProps> = ({ cart }) => {
  const [isOpen, setIsOpen] = React.useState(false)
  const [errorMessage, setErrorMessage] = React.useState("")
  const [offers, setOffers] = React.useState<AdvertisedCoupon[]>([])
  const [applying, setApplying] = React.useState<string | null>(null)
  const [offerError, setOfferError] = React.useState("")

  React.useEffect(() => {
    let cancelled = false
    getCartOffers().then((d) => {
      if (!cancelled) setOffers(d.coupons)
    })
    return () => {
      cancelled = true
    }
  }, [])

  const { promotions = [] } = cart
  const removePromotionCode = async (code: string) => {
    const validPromotions = promotions.filter(
      (promotion) => promotion.code !== code
    )

    await applyPromotions(
      validPromotions.filter((p) => p.code !== undefined).map((p) => p.code!)
    )
  }

  const addPromotionCode = async (formData: FormData) => {
    setErrorMessage("")

    const code = formData.get("code")
    if (!code) {
      return
    }
    const input = document.getElementById("promotion-input") as HTMLInputElement
    const codes = promotions
      .filter((p) => p.code !== undefined)
      .map((p) => p.code!)
    codes.push(code.toString())

    try {
      await applyPromotions(codes)
    } catch (e) {
      setErrorMessage(e instanceof Error ? e.message : String(e))
    }

    if (input) {
      input.value = ""
    }
  }

  const appliedCodes = new Set(
    promotions.map((p) => p.code).filter((c): c is string => Boolean(c))
  )
  // The coupon minimum is checked on the item total before discounts, so
  // this matches what decides whether the code applies.
  const itemTotal = Number(cart.original_item_total ?? cart.item_total ?? 0)
  const currency = cart.currency_code ?? "inr"

  const applyOffer = async (code: string) => {
    setOfferError("")
    setApplying(code)
    try {
      await applyPromotions([...Array.from(appliedCodes), code])
    } catch (e) {
      setOfferError(e instanceof Error ? e.message : String(e))
    } finally {
      setApplying(null)
    }
  }

  return (
    <div className="w-full bg-white flex flex-col">
      <div className="txt-medium">
        {offers.length > 0 && (
          <div className="w-full mb-5" data-testid="available-coupons">
            <Heading className="txt-medium mb-2">Available coupons</Heading>
            <div className="flex flex-col gap-y-2">
              {offers.map((offer) => {
                const applied = appliedCodes.has(offer.code)
                const short =
                  offer.minSpend !== null && itemTotal < offer.minSpend
                    ? offer.minSpend - itemTotal
                    : 0
                return (
                  <div
                    key={offer.code}
                    className="flex items-start justify-between gap-x-3 rounded-md border border-dashed border-gray-300 p-3"
                    data-testid="available-coupon"
                  >
                    <div className="flex flex-col gap-y-1 min-w-0">
                      <span className="flex items-center gap-x-2 flex-wrap">
                        <Badge color="grey" className="font-mono">
                          {offer.code}
                        </Badge>
                        <Text className="txt-small-plus">{offer.title}</Text>
                      </span>
                      {offer.description && (
                        <Text className="txt-small text-ui-fg-subtle">
                          {offer.description}
                        </Text>
                      )}
                      {(offer.freeShipping || offer.minSpend !== null) && (
                        <Text className="txt-small text-ui-fg-subtle">
                          {[
                            offer.freeShipping ? "Includes free delivery" : null,
                            offer.minSpend !== null
                              ? `On orders of ${rupees(offer.minSpend, currency)} or more`
                              : null,
                          ]
                            .filter(Boolean)
                            .join(" · ")}
                        </Text>
                      )}
                      {!applied && short > 0 && (
                        <Text className="txt-small text-orange-700">
                          Add {rupees(short, currency)} more to use this coupon
                        </Text>
                      )}
                    </div>
                    {applied ? (
                      <Badge color="green">Applied</Badge>
                    ) : (
                      <Button
                        variant="secondary"
                        size="small"
                        type="button"
                        disabled={short > 0 || applying !== null}
                        isLoading={applying === offer.code}
                        onClick={() => applyOffer(offer.code)}
                        data-testid="apply-available-coupon"
                      >
                        Apply
                      </Button>
                    )}
                  </div>
                )
              })}
            </div>
            <ErrorMessage
              error={offerError}
              data-testid="available-coupon-error-message"
            />
          </div>
        )}

        <form action={(a) => addPromotionCode(a)} className="w-full mb-5">
          <Label className="flex gap-x-1 my-2 items-center">
            <button
              onClick={() => setIsOpen(!isOpen)}
              type="button"
              className="txt-medium text-ui-fg-interactive hover:text-ui-fg-interactive-hover"
              data-testid="add-discount-button"
            >
              Add Promotion Code(s)
            </button>

            {/* <Tooltip content="You can add multiple promotion codes">
              <InformationCircleSolid color="var(--fg-muted)" />
            </Tooltip> */}
          </Label>

          {isOpen && (
            <>
              <div className="flex w-full gap-x-2">
                <Input
                  className="size-full"
                  id="promotion-input"
                  name="code"
                  type="text"
                  autoFocus={false}
                  data-testid="discount-input"
                />
                <SubmitButton
                  variant="secondary"
                  data-testid="discount-apply-button"
                >
                  Apply
                </SubmitButton>
              </div>

              <ErrorMessage
                error={errorMessage}
                data-testid="discount-error-message"
              />
            </>
          )}
        </form>

        {promotions.length > 0 && (
          <div className="w-full flex items-center">
            <div className="flex flex-col w-full">
              <Heading className="txt-medium mb-2">
                Promotion(s) applied:
              </Heading>

              {promotions.map((promotion) => {
                return (
                  <div
                    key={promotion.id}
                    className="flex items-center justify-between w-full max-w-full mb-2"
                    data-testid="discount-row"
                  >
                    <Text className="flex gap-x-1 items-baseline txt-small-plus w-4/5 pr-1">
                      <span className="truncate" data-testid="discount-code">
                        <Badge
                          color={promotion.is_automatic ? "green" : "grey"}
                        >
                          {promotion.code === COUPON_FREE_SHIPPING_CODE
                            ? "Free delivery"
                            : promotion.code}
                        </Badge>
                        {promotion.code !== COUPON_FREE_SHIPPING_CODE &&
                          promotion.application_method?.value !== undefined &&
                          (promotion.application_method.type === "percentage" ? (
                            <> ({promotion.application_method.value}%)</>
                          ) : promotion.application_method.currency_code !==
                            undefined ? (
                            <>
                              {" "}
                              (
                              {convertToLocale({
                                amount: +promotion.application_method.value,
                                currency_code:
                                  promotion.application_method.currency_code,
                              })}
                              )
                            </>
                          ) : null)}
                        {/* {promotion.is_automatic && (
                          <Tooltip content="This promotion is automatically applied">
                            <InformationCircleSolid className="inline text-zinc-400" />
                          </Tooltip>
                        )} */}
                      </span>
                    </Text>
                    {!promotion.is_automatic && (
                      <button
                        className="flex items-center"
                        onClick={() => {
                          if (!promotion.code) {
                            return
                          }

                          removePromotionCode(promotion.code)
                        }}
                        data-testid="remove-discount-button"
                      >
                        <Trash size={14} />
                        <span className="sr-only">
                          Remove discount code from order
                        </span>
                      </button>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default DiscountCode
