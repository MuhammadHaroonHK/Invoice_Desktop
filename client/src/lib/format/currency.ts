const numberFormatter = new Intl.NumberFormat("en-GB", {
  maximumFractionDigits: 0,
})

/**
 * The billing UI currently displays whole rupees, matching the Figma frame.
 * Monetary values remain numeric in the data layer and should be stored as
 * integer minor units once the billing API is connected.
 */
export function formatCurrency(amount: number) {
  return `Rs ${numberFormatter.format(amount)}`
}

export { numberFormatter as currencyNumberFormatter }
