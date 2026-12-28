const STEPS = [
  { upTo: 1000, cents: 420 },
  { upTo: 5000, cents: 690 },
  { upTo: 20_000, cents: 1190 }
]

export function priceInCents(grams) {
  if (!Number.isInteger(grams) || grams <= 0) throw new RangeError('The weight must be a whole number of grams.')
  const step = STEPS.find(({ upTo }) => grams <= upTo)
  if (!step) throw new RangeError('The parcel is too heavy.')
  return step.cents
}
