import type { PatternId } from './schema';
import { numberText as fmt } from './discovery';
import { clockRadius, clockRate } from './clockRates';

// Reviewed overlaps only. For example, the intercept b of a line is unrelated
// to the integration limit b even when both appear on the same screen.
export const proofSymbols: Partial<Record<PatternId, readonly string[]>> = {
  nautilus: ['b'],
  rose: ['n'],
  lsystem: ['L₀', 'q'],
  piRoll: ['D', 'U', 'π'],
  piArea: ['r'],
  ulam: ['P(k)'],
  sieve: ['p', '√N'],
  blockSeries: ['S', 's', 'ζ(s)'],
  zeta: ['ζ(s)', 'σ', 't'],
  conformal: ['f(z)', '|f′|'],
  primeCount: ['d(n)', 'π(x)'],
  fibSphere: ['Δθ', 'yᵢ'],
  growth: ['a', 'k', 'L'],
  cosmicfractal: ['s'],
  wave: ['A', 'm'],
  chladni: ['n, m'],
  lissajous: ['δ'],
  spirograph: ['d'],
  torusknot: ['p, q', 'R, r'],
  mobius: ['k'],
  tesseract: ['d₄'],
  hyperboloid: ['a'],
  superformula: ['m'],
  threebody: ['G'],
  precession: ['s'],
  kerr: ['a*'],
  timedilation: ['dτ', 'r'],
  retrograde: ['r_rel'],
  darkmatter: ['M(r)'],
  plummer: ['a'],
  inflation: ['H'],
  spacetime: ['c', 'β'],
  pulsar: ['α', 'Ω'],
  supernova: ['E'],
  pulsation: ['ΔR'],
  hrd: ['L'],
  gaussian: ['μ', 'σ'],
  montecarlo: ['τ'],
  analemma: ['ε'],
  lightcurve: ['P', 'k'],
  vectorfield: ['m'],
  orbital_s: ['n'],
  doubleslit: ['λ'],
  bloch: ['P(0)'],
  quasicrystal: ['φ'],
  fourier: ['k'],
  lorenz: ['ρ'],
};

// A related control can change the construction or the example. Constants and
// geometric landmarks without a suitable control remain inspectable.
const controls: Record<PatternId, Record<string, string>> = {
  fibonacci: { 'Δθ': 'angle', 'rₙ': 'count' },
  nautilus: { 'b': 'growth', 'N': 'chambers', 'h': 'pitch' },
  wave: { 'A': 'amplitude', 'm': 'symmetry' },
  lissajous: { 'a:b:c': 'freqA', 'δ': 'phase' },
  lorenz: { 'ρ': 'rho', 'σ, β': 'sigma' },
  rose: { 'n': 'petals', 'L': 'layers', 's': 'openness' },
  fourier: { 'k': 'frequency', 'A': 'amplitude' },
  torusknot: { 'p, q': 'p', 'ρ': 'tube' },
  mobius: { 'k': 'twists', 'Rand': 'width', 'δ': 'ripple' },
  superformula: { 'm': 'symmetry', 'n₁': 'n1', 'Atmung': 'pulse' },
  lsystem: { 'L₁': 'growth', 'q': 'ratio' },
  helix: { 'h': 'turns', 'N': 'rungs' },
  hyperboloid: { 'a': 'waist', 'R': 'waist', 'Δφ': 'twist' },
  platonic: { 'E−K+F': 'order', 'Dual': 'dual', 'δ': 'explode' },
  piRoll: { 'U': 'diameter', 'π': 'roll', 'D': 'diameter' },
  pi: { 'π': 'polygon' },
  piArea: { 'A': 'slices', 'π': 'slices', 'r': 'unfold' },
  growth: { 'k': 'rate', 'L': 'limit', 'a': 'start' },
  ulam: { 'N': 'size' },
  sieve: { '√N': 'limit', 'p': 'primeStep' },
  blockSeries: { 'S': 'terms', 's': 's', 'ζ(s)': 's' },
  zeta: { 'ζ(s)': 'height', 'σ': 'sigma', 't': 'probe' },
  conformal: { 'f(z)': 'func', '∠': 'morph', '|f′|': 'circX' },
  primeCount: { 'π(x)': 'probe', 'd(n)': 'probe' },
  fibSphere: { 'Δθ': 'angle', 'yᵢ': 'count' },
  rossler: { 'c': 'c', 'a, b': 'a' },
  aizawa: { 'a': 'a', 'b, e': 'b' },
  pendulum: { 'g': 'gravity', 'ℓ₂': 'length2' },
  barnsley: { 'N': 'density', 'Wölbung': 'curl' },
  mandelbrot: { 'n': 'iterations', 'c': 'juliaIm' },
  spirograph: { 'R:r': 'outerR', 'd': 'pen' },
  chladni: { 'n, m': 'modeN', 'A': 'amp' },
  klein: { 'R': 'radius' },
  tesseract: { 'd₄': 'distance' },
  galaxy: { 'm': 'arms', 'r₀': 'bulge' },
  parker: { 'v/Ω': 'wind', 'Neigung': 'tilt' },
  inflation: { 'a': 'efolds', 'H': 'hubble' },
  expansion: { 'n': 'exponent', 'd': 'scale' },
  kepler: { 'r(ν)': 'eccentricity', 'a': 'semiMajor', 'e': 'eccentricity' },
  pulsation: { 'ΔR': 'amplitude', 'K': 'doppler' },
  lightcurve: { 'P': 'period', 'k': 'harmonics' },
  cosmicfractal: { 'D': 'depth', 's': 'spread' },
  montecarlo: { 'τ': 'opacity', 'g': 'anisotropy' },
  gaussian: { 'σ': 'sigma', 'μ': 'shift' },
  voronoi: { 'N': 'cells', 'Wand': 'filament' },
  accretion: { 'ω': 'spin', 'Jet': 'jet' },
  galaxyform: { 'Kollaps': 'collapse', 'b': 'bar' },
  nbody: { 'N': 'bodies' },
  vectorfield: { 'm': 'dipole', 'Neigung': 'tilt' },
  geodesics: { 'rₛ': 'mass', 'Δθ': 'impact' },
  cmb: { 'ℓ, m': 'degreeL', 'ΔT': 'relief' },
  threebody: { 'm': 'massRatio', 'G': 'gravity' },
  lagrange: { 'μ': 'mu', 'U': 'depth' },
  resonance: { 'p:q': 'ratioB' },
  precession: { 's': 'shift', 'Δφ': 'shift' },
  hohmann: { 'aₜ': 'rInner', 'Δv': 'slingshot' },
  roche: { 'd/dᵣ': 'distance', 'Gezeiten': 'tidal' },
  kerr: { 'a*': 'spin', 'ω': 'spin' },
  gravwaves: { 'h₊': 'freq', 'h₀': 'amplitude' },
  bhmerger: { 'q': 'massRatio', 'Ringdown': 'ringdown' },
  timedilation: { 'dτ': 'mass', 'rₛ': 'mass' },
  galaxymerge: { 'Abstand': 'separation', 'Gezeiten': 'tidalTail' },
  darkmatter: { 'v(r)': 'scaleR', 'M(r)': 'haloMass' },
  plummer: { 'a': 'coreRadius', 'n': 'sersic' },
  friedmann: { 'ΩΛ': 'omegaL', 'a(t)': 'omegaM' },
  spacetime: { 'β': 'velocity' },
  pulsar: { 'α': 'tilt', 'Ω': 'spin' },
  supernova: { 'E': 'energy', 'N': 'filaments' },
  planck: { 'λₘₐₓ': 'tempMax', 'T⁴': 'tempMax' },
  hrd: { 'L': 'ageSpread' },
  saturnrings: { 'Lücke': 'gapWidth' },
  retrograde: { 'T₂/T₁': 'ratio', 'r_rel': 'outerR' },
  eclipse: { 'Schatten': 'moonDist', 'i': 'tilt' },
  analemma: { 'ε': 'axialTilt', 'Präzession': 'precess' },
  alfven: { 'B₀': 'tension', 'N': 'fluxTubes' },
  kelvinhelmholtz: { 'Δv': 'shear', 'λ': 'waves' },
  cme: { 'Drill': 'twist', 'Ausbruch': 'eruption' },
  orbitals: { 'n ℓ m': 'n', '∣ψ∣²': 'density' },
  doubleslit: { 'd': 'slitSep', 'λ': 'wavelength' },
  bloch: { 'θ': 'theta', 'φ': 'phi', 'P(0)': 'theta' },
  tunneling: { 'V₀': 'barrierV', 'T': 'width' },
  protein: { 'Faltung': 'foldMix' },
  mitosis: { 'Spindel': 'spindles', 'Paare': 'chromosomes' },
  axon: { 'N': 'nodes', 'Myelin': 'myelin' },
  bravais: { 'Zelle': 'latticeType' },
  buckyball: { 'C₆₀': 'allotrope', 'Phonon': 'ripple' },
  quasicrystal: { 'Schale': 'shells' },
  orbital_s: { 'n': 'n', 'r²R²': 'n' },
  orbital_p: { 'n': 'n', 'Knoten': 'm' },
  orbital_d: { 'm': 'm', 'Knoten': 'm' },
  orbital_f: { 'm': 'm', 'Knoten': 'm' },
  linear2d: {},
  exponential2d: {},
  parabola2d: {},
  plotter2d: { h: 'secantH', 'Δy/h': 'secantH' },
  euler2d: { 'eⁱᶿ': 'freq', 'cos θ': 'phaseDeg', 'sin θ': 'phaseDeg' },
};

export function formulaControl(id: PatternId, symbol: string, v: Record<string,number>) {
  if (id === 'pi') return 'polygon';
  if (id === 'piArea' && v.mode >= .5) return 'rate';
  if (id === 'mandelbrot' && symbol === 'c' && v.juliaMode < .5) return;
  return controls[id][symbol];
}

// Show substitutions only where the displayed values determine the result.
export function substitution(id: PatternId, symbol: string, v: Record<string, number>) {
  const x = (key: string) => fmt(v[key]);
  switch (id) {
    case 'nautilus': if (symbol === 'b') return `Pro Runde wächst der Radius um den Faktor e^(2π · ${x('growth')}) ≈ ${fmt(Math.exp(2*Math.PI*v.growth))}.`; break;
    case 'rose': if (symbol === 'n') return `Winkelabstand = 360° / ${x('petals')} ≈ ${fmt(360/v.petals)}°`; break;
    case 'fibonacci': if (symbol === 'Δθ') return `8 Schritte · ${x('angle')}° = ${fmt(8*v.angle)}° ≈ ${fmt(v.angle/45)} Runden`; break;
    case 'piRoll': return `U = π · ${x('diameter')} ≈ ${fmt(Math.PI*v.diameter)}`;
    case 'pi': return `Bei n = ${x('polygon')} bilden n · sin(π/n) und n · tan(π/n) die beiden Schranken für π.`;
    case 'kepler': return `Kleinster Abstand = ${x('semiMajor')} · (1 − ${x('eccentricity')}) ≈ ${fmt(v.semiMajor*(1-v.eccentricity))}`;
    case 'timedilation': return `Innere Uhr · 10 s · √(1 − ${x('mass')} / ${fmt(clockRadius(0))}) ≈ ${fmt(10*clockRate(v.mass,0))} s`;
    case 'bloch': if (symbol !== 'φ') return `Zu Beginn gilt P(0) = cos²(${x('theta')}° / 2) ≈ ${fmt(100*Math.cos(v.theta*Math.PI/360)**2)} %.`; break;
    case 'planck': if (symbol === 'λₘₐₓ') return `λₘₐₓ ≈ 2 897 772 nm · K / ${x('tempMax')} K ≈ ${fmt(2897772/v.tempMax)} nm`; break;
    case 'nbody': if (symbol === 'N') return `Zahl der Paare = ${v.bodies} · (${v.bodies} − 1) / 2 = ${v.bodies*(v.bodies-1)/2}`; break;
    case 'ulam': return `Felder = ${v.size}² = ${v.size**2}`;
    case 'lagrange': if (symbol === 'μ') {
      const test = 27*v.mu*(1-v.mu);
      return `27 · ${x('mu')} · (1 − ${x('mu')}) ≈ ${fmt(test)}. Für lineare Stabilität muss das Ergebnis kleiner als 1 sein.`;
    } break;
    case 'resonance': {
      const p = v.ratioA, q = Math.max(p+1,v.ratioB);
      return `In der Zeit für ${p} äußere Umläufe schafft der innere Planet ${q} Umläufe.` + (q !== v.ratioB ? ' Das Modell setzt q mindestens auf p + 1.' : '');
    }
    case 'hyperboloid': return `Taillenradius = ${x('waist')} · |cos(${x('twist')}° / 2)| ≈ ${fmt(v.waist*Math.abs(Math.cos(v.twist*Math.PI/360)))}`;
    case 'euler2d': if (symbol !== 'π') {
      const a = v.phaseDeg*Math.PI/180;
      return `Startpunkt bei ${x('phaseDeg')}° · (cos θ, sin θ) ≈ (${fmt(Math.cos(a))} | ${fmt(Math.sin(a))})`;
    }
  }
}
