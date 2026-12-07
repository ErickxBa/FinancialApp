export function roundCurrency(value: number): number {
  if (!Number.isFinite(value)) {
    throw new RangeError("El valor monetario debe ser un número finito.");
  }
  const sign = value < 0 ? -1 : 1;
  const rounded =
    (sign * Math.round((Math.abs(value) + Number.EPSILON) * 100)) / 100;
  return Object.is(rounded, -0) ? 0 : rounded;
}

export function addCurrency(a: number, b: number): number {
  return roundCurrency(roundCurrency(a) + roundCurrency(b));
}

export function subtractCurrency(a: number, b: number): number {
  return roundCurrency(roundCurrency(a) - roundCurrency(b));
}

export function sumCurrency(values: readonly number[]): number {
  return values.reduce((acc, current) => addCurrency(acc, current), 0);
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}
