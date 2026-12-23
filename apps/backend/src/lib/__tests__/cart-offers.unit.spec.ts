import { codesAfter, validateSettings, COUPON_FREE_SHIPPING_CODE } from "../cart-offers"

const cart = {
  items: [{ adjustments: [{ code: "SAVE10" }, { code: COUPON_FREE_SHIPPING_CODE }] }],
  shipping_methods: [{ adjustments: [{ code: COUPON_FREE_SHIPPING_CODE }] }],
}

describe("codesAfter", () => {
  it("adds to the codes already applied, leaving out the free-shipping promotion", () => {
    expect(codesAfter(cart, "add", ["NEW"]).sort()).toEqual(["NEW", "SAVE10"])
  })
  it("removes codes", () => {
    expect(codesAfter(cart, "remove", ["SAVE10"])).toEqual([])
  })
  it("replaces codes", () => {
    expect(codesAfter(cart, "replace", ["OTHER"])).toEqual(["OTHER"])
  })
})

describe("validateSettings coupons", () => {
  it("defaults freeShipping to false for settings saved before the flag", () => {
    const s = validateSettings({ coupons: [{ code: "A", title: "t" }] })
    expect(s.coupons[0].freeShipping).toBe(false)
  })
  it("keeps freeShipping", () => {
    const s = validateSettings({ coupons: [{ code: "A", title: "t", freeShipping: true }] })
    expect(s.coupons[0].freeShipping).toBe(true)
  })
  it("refuses to list the managed promotion", () => {
    expect(() =>
      validateSettings({ coupons: [{ code: COUPON_FREE_SHIPPING_CODE, title: "t" }] })
    ).toThrow(/managed/)
  })
})
