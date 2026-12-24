import { PaletteConfig, PatternId } from '../patterns/types';
import { BuilderPackKey, PATTERN_TO_PACK } from '../patterns/modelPacks';
import { ActivePatternObject } from './builderShared';
import { buildFibonacci } from './coreFibonacciBuilder';

export type {
  ActivePatternObject,
  DragHandleSpec,
  DragUpdateResult,
  PiStats,
} from './builderShared';
export {
  drawWireframe,
  disposeObjectTree,
} from './builderShared';

type CoreNatureMod = typeof import('./coreNatureBuilders');
type CoreFormsMod = typeof import('./coreFormBuilders');
type ExtendedMod = typeof import('./extendedBuilders');
type CosmosMod = typeof import('./cosmosBuilders');
type AstroOrbitalMod = typeof import('./astroOrbitalBuilders');
type AstroCosmosMod = typeof import('./astroCosmosBuilders');
type QuantumBioCrystalMod = typeof import('./quantumBioCrystalBuilders');
type HydrogenOrbitalMod = typeof import('./hydrogenOrbitalBuilders');
type Equations2DMod = typeof import('./equations2dBuilders');

interface PackModuleMap {
  fibonacci: { buildFibonacci: typeof buildFibonacci };
  'core-nature': CoreNatureMod;
  'core-forms': CoreFormsMod;
  extended: ExtendedMod;
  cosmos: CosmosMod;
  'astro-orbital': AstroOrbitalMod;
  'astro-cosmos': AstroCosmosMod;
  'quantum-bio-crystal': QuantumBioCrystalMod;
  'hydrogen-orbitals': HydrogenOrbitalMod;
  'equations-2d': Equations2DMod;
}

const resolvedPacks: Partial<PackModuleMap> = {
  fibonacci: { buildFibonacci },
};

const pendingPacks: Partial<Record<BuilderPackKey, Promise<void>>> = {};

function loadPack(pack: BuilderPackKey): Promise<void> {
  if (resolvedPacks[pack]) return Promise.resolve();
  const inflight = pendingPacks[pack];
  if (inflight) return inflight;

  let loader: Promise<void>;
  switch (pack) {
    case 'fibonacci':
      resolvedPacks.fibonacci = { buildFibonacci };
      loader = Promise.resolve();
      break;
    case 'core-nature':
      loader = import('./coreNatureBuilders').then((mod) => {
        resolvedPacks['core-nature'] = mod;
      });
      break;
    case 'core-forms':
      loader = import('./coreFormBuilders').then((mod) => {
        resolvedPacks['core-forms'] = mod;
      });
      break;
    case 'extended':
      loader = import('./extendedBuilders').then((mod) => {
        resolvedPacks.extended = mod;
      });
      break;
    case 'cosmos':
      loader = import('./cosmosBuilders').then((mod) => {
        resolvedPacks.cosmos = mod;
      });
      break;
    case 'astro-orbital':
      loader = import('./astroOrbitalBuilders').then((mod) => {
        resolvedPacks['astro-orbital'] = mod;
      });
      break;
    case 'astro-cosmos':
      loader = import('./astroCosmosBuilders').then((mod) => {
        resolvedPacks['astro-cosmos'] = mod;
      });
      break;
    case 'quantum-bio-crystal':
      loader = import('./quantumBioCrystalBuilders').then((mod) => {
        resolvedPacks['quantum-bio-crystal'] = mod;
      });
      break;
    case 'hydrogen-orbitals':
      loader = import('./hydrogenOrbitalBuilders').then((mod) => {
        resolvedPacks['hydrogen-orbitals'] = mod;
      });
      break;
    case 'equations-2d':
      loader = import('./equations2dBuilders').then((mod) => {
        resolvedPacks['equations-2d'] = mod;
      });
      break;
  }

  // Schlägt das Nachladen fehl (Netz, neue Version), den Versuch vergessen,
  // damit ein späterer Aufruf es erneut probiert.
  const tracked = loader.catch((err) => {
    delete pendingPacks[pack];
    throw err;
  });
  pendingPacks[pack] = tracked;
  return tracked;
}

function buildFromPack(
  id: PatternId,
  values: Record<string, number>,
  palette: PaletteConfig
): ActivePatternObject {
  switch (id) {
    case 'fibonacci':
      return buildFibonacci(values, palette);

    case 'nautilus':
      return resolvedPacks['core-nature']!.buildNautilus(values, palette);
    case 'wave':
      return resolvedPacks['core-nature']!.buildWave(values, palette);
    case 'lissajous':
      return resolvedPacks['core-nature']!.buildLissajous(values, palette);
    case 'lorenz':
      return resolvedPacks['core-nature']!.buildLorenz(values, palette);
    case 'rose':
      return resolvedPacks['core-nature']!.buildRose(values, palette);
    case 'fourier':
      return resolvedPacks['core-nature']!.buildFourier(values, palette);
    case 'lsystem':
      return resolvedPacks['core-nature']!.buildLSystem(values, palette);
    case 'helix':
      return resolvedPacks['core-nature']!.buildHelix(values, palette);
    case 'piRoll':
      return resolvedPacks['core-nature']!.buildPiRoll(values, palette);
    case 'pi':
      return resolvedPacks['core-nature']!.buildPiArchimedes(values, palette);
    case 'piArea':
      return resolvedPacks['core-nature']!.buildPiArea(values, palette);

    case 'torusknot':
      return resolvedPacks['core-forms']!.buildTorusKnot(values, palette);
    case 'mobius':
      return resolvedPacks['core-forms']!.buildMobius(values, palette);
    case 'superformula':
      return resolvedPacks['core-forms']!.buildSuperformula(values, palette);
    case 'hyperboloid':
      return resolvedPacks['core-forms']!.buildHyperboloid(values, palette);
    case 'platonic':
      return resolvedPacks['core-forms']!.buildPlatonic(values, palette);

    case 'conformal':
      return resolvedPacks['core-forms']!.buildConformal(values, palette);

    case 'zeta':
      return resolvedPacks['core-forms']!.buildZeta(values, palette);

    case 'blockSeries':
      return resolvedPacks['core-forms']!.buildBlockSeries(values, palette);

    case 'growth':
      return resolvedPacks.extended!.buildGrowth(values, palette);
    case 'ulam':
      return resolvedPacks.extended!.buildUlam(values, palette);
    case 'sieve':
      return resolvedPacks.extended!.buildSieve(values, palette);
    case 'primeCount':
      return resolvedPacks.extended!.buildPrimeCount(values, palette);
    case 'fibSphere':
      return resolvedPacks.extended!.buildFibSphere(values, palette);
    case 'rossler':
      return resolvedPacks.extended!.buildRossler(values, palette);
    case 'aizawa':
      return resolvedPacks.extended!.buildAizawa(values, palette);
    case 'pendulum':
      return resolvedPacks.extended!.buildPendulum(values, palette);
    case 'barnsley':
      return resolvedPacks.extended!.buildBarnsley(values, palette);
    case 'mandelbrot':
      return resolvedPacks.extended!.buildMandelbrot(values, palette);
    case 'spirograph':
      return resolvedPacks.extended!.buildSpirograph(values, palette);
    case 'chladni':
      return resolvedPacks.extended!.buildChladni(values, palette);
    case 'klein':
      return resolvedPacks.extended!.buildKlein(values, palette);
    case 'tesseract':
      return resolvedPacks.extended!.buildTesseract(values, palette);

    case 'galaxy':
      return resolvedPacks.cosmos!.buildGalaxy(values, palette);
    case 'parker':
      return resolvedPacks.cosmos!.buildParker(values, palette);
    case 'inflation':
      return resolvedPacks.cosmos!.buildInflation(values, palette);
    case 'expansion':
      return resolvedPacks.cosmos!.buildExpansion(values, palette);
    case 'kepler':
      return resolvedPacks.cosmos!.buildKepler(values, palette);
    case 'pulsation':
      return resolvedPacks.cosmos!.buildPulsation(values, palette);
    case 'lightcurve':
      return resolvedPacks.cosmos!.buildLightcurve(values, palette);
    case 'cosmicfractal':
      return resolvedPacks.cosmos!.buildCosmicFractal(values, palette);
    case 'montecarlo':
      return resolvedPacks.cosmos!.buildMontecarlo(values, palette);
    case 'gaussian':
      return resolvedPacks.cosmos!.buildGaussian(values, palette);
    case 'voronoi':
      return resolvedPacks.cosmos!.buildVoronoi(values, palette);
    case 'accretion':
      return resolvedPacks.cosmos!.buildAccretion(values, palette);
    case 'galaxyform':
      return resolvedPacks.cosmos!.buildGalaxyForm(values, palette);
    case 'nbody':
      return resolvedPacks.cosmos!.buildNBody(values, palette);
    case 'vectorfield':
      return resolvedPacks.cosmos!.buildVectorField(values, palette);
    case 'geodesics':
      return resolvedPacks.cosmos!.buildGeodesics(values, palette);
    case 'cmb':
      return resolvedPacks.cosmos!.buildCmb(values, palette);

    case 'threebody':
      return resolvedPacks['astro-orbital']!.buildThreeBody(values, palette);
    case 'lagrange':
      return resolvedPacks['astro-orbital']!.buildLagrange(values, palette);
    case 'resonance':
      return resolvedPacks['astro-orbital']!.buildResonance(values, palette);
    case 'precession':
      return resolvedPacks['astro-orbital']!.buildPrecession(values, palette);
    case 'hohmann':
      return resolvedPacks['astro-orbital']!.buildHohmann(values, palette);
    case 'roche':
      return resolvedPacks['astro-orbital']!.buildRoche(values, palette);
    case 'kerr':
      return resolvedPacks['astro-orbital']!.buildKerr(values, palette);
    case 'gravwaves':
      return resolvedPacks['astro-orbital']!.buildGravWaves(values, palette);
    case 'bhmerger':
      return resolvedPacks['astro-orbital']!.buildBhMerger(values, palette);
    case 'timedilation':
      return resolvedPacks['astro-orbital']!.buildTimeDilation(values, palette);
    case 'saturnrings':
      return resolvedPacks['astro-orbital']!.buildSaturnRings(values, palette);
    case 'retrograde':
      return resolvedPacks['astro-orbital']!.buildRetrograde(values, palette);
    case 'eclipse':
      return resolvedPacks['astro-orbital']!.buildEclipse(values, palette);

    case 'galaxymerge':
      return resolvedPacks['astro-cosmos']!.buildGalaxyMerge(values, palette);
    case 'darkmatter':
      return resolvedPacks['astro-cosmos']!.buildDarkMatter(values, palette);
    case 'plummer':
      return resolvedPacks['astro-cosmos']!.buildPlummer(values, palette);
    case 'friedmann':
      return resolvedPacks['astro-cosmos']!.buildFriedmann(values, palette);
    case 'spacetime':
      return resolvedPacks['astro-cosmos']!.buildSpacetime(values, palette);
    case 'pulsar':
      return resolvedPacks['astro-cosmos']!.buildPulsar(values, palette);
    case 'supernova':
      return resolvedPacks['astro-cosmos']!.buildSupernova(values, palette);
    case 'planck':
      return resolvedPacks['astro-cosmos']!.buildPlanck(values, palette);
    case 'hrd':
      return resolvedPacks['astro-cosmos']!.buildHrd(values, palette);
    case 'analemma':
      return resolvedPacks['astro-cosmos']!.buildAnalemma(values, palette);
    case 'alfven':
      return resolvedPacks['astro-cosmos']!.buildAlfven(values, palette);
    case 'kelvinhelmholtz':
      return resolvedPacks['astro-cosmos']!.buildKelvinHelmholtz(
        values,
        palette
      );
    case 'cme':
      return resolvedPacks['astro-cosmos']!.buildCme(values, palette);

    case 'orbitals':
      return resolvedPacks['quantum-bio-crystal']!.buildOrbitals(
        values,
        palette
      );
    case 'doubleslit':
      return resolvedPacks['quantum-bio-crystal']!.buildDoubleSlit(
        values,
        palette
      );
    case 'bloch':
      return resolvedPacks['quantum-bio-crystal']!.buildBloch(values, palette);
    case 'tunneling':
      return resolvedPacks['quantum-bio-crystal']!.buildTunneling(
        values,
        palette
      );
    case 'protein':
      return resolvedPacks['quantum-bio-crystal']!.buildProtein(
        values,
        palette
      );
    case 'mitosis':
      return resolvedPacks['quantum-bio-crystal']!.buildMitosis(
        values,
        palette
      );
    case 'axon':
      return resolvedPacks['quantum-bio-crystal']!.buildAxon(values, palette);
    case 'bravais':
      return resolvedPacks['quantum-bio-crystal']!.buildBravais(
        values,
        palette
      );
    case 'buckyball':
      return resolvedPacks['quantum-bio-crystal']!.buildBuckyball(
        values,
        palette
      );
    case 'quasicrystal':
      return resolvedPacks['quantum-bio-crystal']!.buildQuasicrystal(
        values,
        palette
      );

    case 'orbital_s':
      return resolvedPacks['hydrogen-orbitals']!.buildOrbitalS(
        values,
        palette
      );
    case 'orbital_p':
      return resolvedPacks['hydrogen-orbitals']!.buildOrbitalP(
        values,
        palette
      );
    case 'orbital_d':
      return resolvedPacks['hydrogen-orbitals']!.buildOrbitalD(
        values,
        palette
      );
    case 'orbital_f':
      return resolvedPacks['hydrogen-orbitals']!.buildOrbitalF(
        values,
        palette
      );

    case 'linear2d':
      return resolvedPacks['equations-2d']!.buildLinear2D(values, palette);
    case 'exponential2d':
      return resolvedPacks['equations-2d']!.buildExponential2D(
        values,
        palette
      );
    case 'parabola2d':
      return resolvedPacks['equations-2d']!.buildParabola2D(values, palette);
    case 'plotter2d':
      return resolvedPacks['equations-2d']!.buildPlotter2D(values, palette);
    case 'euler2d':
      return resolvedPacks['equations-2d']!.buildEuler2D(values, palette);
  }
}

export function createPatternObjectSyncIfReady(
  id: PatternId,
  values: Record<string, number>,
  palette: PaletteConfig
): ActivePatternObject | null {
  const pack = PATTERN_TO_PACK[id];
  if (!resolvedPacks[pack]) return null;
  return buildFromPack(id, values, palette);
}

/** Lädt nur den Code. Erst der noch aktuelle Aufrufer baut das Modell. */
export function loadPatternPack(id: PatternId): Promise<void> {
  return loadPack(PATTERN_TO_PACK[id]);
}
