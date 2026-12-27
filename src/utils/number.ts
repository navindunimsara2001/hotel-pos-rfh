export const num = (v?: number | null) => (v === null || v === undefined ? 0 : v);

// toPrecision(15) strips float noise first (2500.555 * 100 = 250055.49999999997)
// so half-cents round up.
export const round2 = (n: number): number => Math.round(Number((n * 100).toPrecision(15))) / 100;
