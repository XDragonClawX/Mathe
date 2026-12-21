// Fixed radii in model units. All stationary clocks stay outside even the largest horizon (1.35).
export const clockRadius = (fraction: number) => 1.5 + 2.1 * fraction;
export const clockRate = (rs: number, fraction: number) => Math.sqrt(1 - rs / clockRadius(fraction));
export const clockHeight = (depth: number, fraction: number) => 0.95 - 1.85 * depth / (0.35 + 1.25 * fraction);

