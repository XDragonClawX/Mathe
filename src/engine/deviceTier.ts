export type QualityTier = 'high' | 'balanced' | 'eco';

export interface DeviceQualityProfile {
  tier: QualityTier;
  isSoftwareGl: boolean;
  maxDpr: number;
  particleScale: number;
  quantumScale: number;
  dustScale: number;
  msaaSamples: number;
  bloomScale: number;
  disableBloomByDefault: boolean;
}

export function detectDeviceQuality(
  isSoftwareGl: boolean
): DeviceQualityProfile {
  if (isSoftwareGl) {
    return {
      tier: 'eco',
      isSoftwareGl: true,
      maxDpr: 1,
      particleScale: 0.32,
      quantumScale: 0.32,
      dustScale: 0.35,
      msaaSamples: 0,
      bloomScale: 0,
      disableBloomByDefault: true,
    };
  }

  const nav =
    typeof navigator !== 'undefined'
      ? (navigator as Navigator & {
          deviceMemory?: number;
          connection?: { saveData?: boolean };
        })
      : undefined;

  const cores = nav?.hardwareConcurrency ?? 8;
  const mem = nav?.deviceMemory ?? 8;
  const saveData = Boolean(nav?.connection?.saveData);
  const prefersReduced =
    typeof window !== 'undefined' &&
    Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  const isSmallTouch =
    typeof window !== 'undefined' &&
    Boolean(window.matchMedia?.('(pointer: coarse)').matches) &&
    Math.min(window.innerWidth, window.innerHeight) < 820;

  if (saveData || prefersReduced || cores <= 2 || mem <= 2) {
    return {
      tier: 'eco',
      isSoftwareGl: false,
      maxDpr: 1.25,
      particleScale: 0.45,
      quantumScale: 0.45,
      dustScale: 0.45,
      msaaSamples: 0,
      bloomScale: 0.72,
      disableBloomByDefault: true,
    };
  }

  if (cores <= 4 || mem <= 4 || isSmallTouch) {
    return {
      tier: 'balanced',
      isSoftwareGl: false,
      maxDpr: 1.5,
      particleScale: 0.68,
      quantumScale: 0.68,
      dustScale: 0.65,
      msaaSamples: 2,
      bloomScale: 0.85,
      disableBloomByDefault: false,
    };
  }

  return {
    tier: 'high',
    isSoftwareGl: false,
    maxDpr: 2,
    particleScale: 1,
    quantumScale: 1,
    dustScale: 1,
    msaaSamples: 4,
    bloomScale: 1,
    disableBloomByDefault: false,
  };
}
