import { filmId, filmHash, isFilmHash } from './films/address';
import { worldFor } from './patterns/worlds';
import type { WalkId } from './patterns/walkthroughs';
import type { LibrarySection } from './components/librarySections';
import {
  CSSProperties,
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
  type RefObject,
} from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { loadSound, storageKey } from './audio/preferences';
import { AmbientSynth } from './audio/AmbientSynth';
import { micModel } from './audio/micMapping';
import { AppHeader, HeaderMenuId } from './components/AppHeader';
import type { CommandAction } from './components/CommandPalette';
import type { SeriesBook } from './patterns/series';
import { MeasureOverlay } from './components/MeasureOverlay';
import { MicControls } from './components/MicControls';
import type { PiHistoryPoint } from './components/PiConvergenceChart';
import { hasTopicLiveChart } from './patterns/categories';
import type { PickedItem } from './engine/pickInspector';
import type { FactorOverlayMode } from './engine/factor3DOverlay';
import type { ImageOptions } from './components/ShareMenu';
import { ShortcutHelp } from './components/ShortcutHelp';
import {
  DEFAULT_SPIRAL_SETTINGS,
  SpiralSettings,
} from './components/SpiralControls';
import type { TechCalloutsHandle } from './components/TechCallouts';
import { hasLiveMath } from './patterns/liveIds';
import { TourOverlay } from './components/TourOverlay';
import { ValuesPanel } from './components/ValuesPanel';
import { ViewBar } from './components/ViewBar';
import {
  BloomConfig,
  CameraPreset,
  ClippingConfig,
  DEFAULT_BLOOM_CONFIG,
  DEFAULT_WIREFRAME,
  DEFAULT_CLIPPING_CONFIG,
  DragHudState,
  MathSceneController,
  MeasurementResult,
} from './engine/MathSceneController';
import { PiStats } from './engine/patternBuilders';
import { useParamAnimation } from './hooks/useParamAnimation';
import { useValueHistory } from './hooks/useValueHistory';
import { usePresentation } from './hooks/usePresentation';
import { useSceneStatus } from './hooks/useSceneStatus';
import { useTours } from './hooks/useTours';
import { SceneNotices } from './components/SceneNotices';
import { buildCommandActions } from './commands/buildCommandActions';
import { StepExplainCard } from './components/StepExplainCard';
import type { SpiralMode } from './patterns/phyllotaxis';
import { useAppShortcuts } from './hooks/useAppShortcuts';
import { useMicrophone } from './hooks/useMicrophone';
import {
  is2DPattern,
  supports2DAnalysis,
  supportsCustomFormula,
  supportsSpiralGuide,
} from './patterns/categories';
import {
  CustomFormulaId,
  DEFAULT_ANALYSIS_2D,
  Equation2DStats,
  getStoredCustomFormula,
  liveEquation2DStats,
  setStoredCustomFormula,
} from './utils/equation2dStore';
import {
  formatExponentialFormula,
  formatLinearFormula,
  formatParabolaFormula,
  parseMathFormula,
} from './utils/formulaParser';

const FibonacciGrowthChart = lazy(() =>
  import('./components/FibonacciGrowthChart').then((m) => ({
    default: m.FibonacciGrowthChart,
  }))
);
const PiConvergenceChart = lazy(() =>
  import('./components/PiConvergenceChart').then((m) => ({
    default: m.PiConvergenceChart,
  }))
);
const PrimeAnalyticsChart = lazy(() =>
  import('./components/PrimeAnalyticsChart').then((m) => ({
    default: m.PrimeAnalyticsChart,
  }))
);
const FibSphereChart = lazy(() =>
  import('./components/FibSphereChart').then((m) => ({
    default: m.FibSphereChart,
  }))
);
const TopicLiveChart = lazy(() =>
  import('./components/TopicLiveChart').then((m) => ({
    default: m.TopicLiveChart,
  }))
);
import {
  AllPatternValues,
  createDefaultValues,
  FourierPreset,
  PALETTES,
  PaletteId,
  PATTERN_MAP,
  PatternId,
  sanitizePatternValues,
} from './patterns/types';
import {
  BookmarkStore,
  createBookmarkId,
  loadBookmarks,
  ParamBookmark,
  saveBookmarks,
} from './utils/bookmarks';
import {
  loadFavorites,
  saveFavorites,
  toggleFavoriteId,
} from './utils/favorites';
import {
  captionPainter,
  downloadCanvas,
  imageFileName,
  paintOverlays,
  snapshotOverlays,
} from './utils/exportImage';
import {
  buildHash,
  parseHash,
  SharedView,
} from './utils/shareLink';

import {
  clearLearningStorage,
  loadDiscoveries,
  loadExploredModels,
  loadLearningNotes,
  loadSolvedQuiz,
  saveDiscoveries,
  saveExploredModels,
  saveLearningNotes,
  saveSolvedQuiz,
  type LearningNotes,
} from './utils/learningProgress';
import { useStageFocus } from './hooks/useStageFocus';
import { enableTasks, useTasksEnabled } from './hooks/useTasksEnabled';
import { adjacentPattern } from './patterns/categories';
import { EdgeSwipe } from './components/EdgeSwipe';

const DEFAULT_PATTERN: PatternId = 'torusknot';

const loadExplore = () => import('./components/ModelSidebar');
const ModelSidebar = lazy(() => loadExplore().then(m => ({ default: m.ModelSidebar })));
const ShareMenu = lazy(() => import('./components/ShareMenu').then(m => ({ default: m.ShareMenu })));
const FormulaBar = lazy(() => import('./components/FormulaBar').then(m => ({ default: m.FormulaBar })));
const LiveMath = lazy(() => import('./components/LiveMath').then(m => ({ default: m.LiveMath })));
const FilmLibrary=lazy(()=>import('./components/FilmLibrary'));
const FilmPlayer = lazy(() => import('./components/FilmPlayer').then(m => ({ default: m.FilmPlayer })));
const Presentation = lazy(() => import('./components/Presentation').then(m => ({ default: m.Presentation })));
const CommandPalette = lazy(() => import('./components/CommandPalette').then(m => ({ default: m.CommandPalette })));
const KnowledgeMap = lazy(() => import('./components/KnowledgeMap'));
const Studio = lazy(() => import('./components/Studio'));
const LearningEntry = lazy(() => import('./components/LearningEntry'));
const PointInspector = lazy(() => import('./components/PointInspector').then(m => ({ default: m.PointInspector })));
const GoldenSpiralOverlay = lazy(() => import('./components/GoldenSpiralOverlay').then(m => ({ default: m.GoldenSpiralOverlay })));
const Walkthrough = lazy(() => import('./components/Walkthrough'));
const ExperimentPanel = lazy(() => import('./components/ExperimentPanel'));
const InfoDrawer = lazy(() => import('./components/InfoDrawer').then(m => ({ default: m.InfoDrawer })));
const TechCallouts = lazy(() => import('./components/TechCallouts').then(m => ({ default: m.TechCallouts })));
const loadViewMenus = () => import('./components/ViewMenu');
const ViewMenu = lazy(() => loadViewMenus().then(m => ({ default: m.ViewMenu })));
const LookMenu = lazy(() => loadViewMenus().then(m => ({ default: m.LookMenu })));
const ClipMenu = lazy(() => loadViewMenus().then(m => ({ default: m.ClipMenu })));
const CameraMenu = lazy(() => loadViewMenus().then(m => ({ default: m.CameraMenu })));
const ShowMenu = lazy(() => loadViewMenus().then(m => ({ default: m.ShowMenu })));
const TangentMenu = lazy(() => loadViewMenus().then(m => ({ default: m.TangentMenu })));

function OptionalPanel({ children, onClose, label }: {
  children: ReactNode;
  onClose: () => void;
  label: string;
}) {
  const notice = 'fixed bottom-24 left-1/2 z-50 -translate-x-1/2 rounded-lg bg-neutral-900 p-3 text-sm text-white shadow-xl';
  return (
    <ErrorBoundary fallback={<button className={notice} onClick={onClose}>{label} nicht verfügbar · Schließen</button>}>
      <Suspense fallback={<button className={notice} onClick={onClose}>{label} wird geladen … Abbrechen</button>}>
        {children}
      </Suspense>
    </ErrorBoundary>
  );
}

const COLUMN_MIN = 900;
const desktopMedia = window.matchMedia('(min-width: 900px)');
function subscribeToDesktop(notify: () => void) {
  desktopMedia.addEventListener('change', notify);
  return () => desktopMedia.removeEventListener('change', notify);
}

// Entspricht Tailwinds md:block. Das Diagramm erst bei genügend Platz laden.
const chartMedia = window.matchMedia('(min-width: 48rem)');
function subscribeToChartWidth(notify: () => void) {
  chartMedia.addEventListener('change', notify);
  return () => chartMedia.removeEventListener('change', notify);
}
function ChartSlot({ children }: { children: ReactNode }) {
  const visible = useSyncExternalStore(subscribeToChartWidth, () => chartMedia.matches);
  if (!visible) return null;
  return (
    <ErrorBoundary fallback={
      <p role="status" className="fixed bottom-24 right-5 z-20 rounded-lg bg-black/80 p-3 text-xs text-white">
        Das Diagramm ist derzeit nicht verfügbar.
      </p>
    }>
      <Suspense fallback={null}>{children}</Suspense>
    </ErrorBoundary>
  );
}

type MenuId = HeaderMenuId;


/** Model, slider values and color from the URL, or the start model. */
function readSharedView(): SharedView {
  return (
    parseHash(window.location.hash) ?? {
      patternId: DEFAULT_PATTERN,
      values: sanitizePatternValues(DEFAULT_PATTERN),
      paletteId: worldFor(DEFAULT_PATTERN).paletteId,
      worldColors: true,
    }
  );
}

function useSceneLayer(
  controller: RefObject<MathSceneController | null>,
  key: 'particles' | 'quantumStorm',
  onError: (message: string) => void,
  initiallyEnabled = false
) {
  const [enabled, setEnabled] = useState(initiallyEnabled);
  const toggle = useCallback(() => setEnabled(value => !value), []);
  useEffect(() => {
    if (!enabled || !controller.current) return;
    const request = new AbortController();
    controller.current.mountLayer(key, request.signal).catch(error => {
      if (request.signal.aborted) return;
      console.error('[PhiRaum]', key, error);
      setEnabled(false);
      onError(key === 'particles' ? 'Partikel konnten nicht geladen werden.' : 'Das Quantennetz konnte nicht geladen werden.');
    });
    return () => request.abort();
  }, [enabled, controller, key, onError]);
  return [enabled, toggle] as const;
}

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  useStageFocus(mountRef);
  const controllerRef = useRef<MathSceneController | null>(null);
  const synthRef = useRef<AmbientSynth | null>(null);
  const calloutsRef = useRef<TechCalloutsHandle | null>(null);
  const tweenFrameRef = useRef<number | null>(null);

  const [initialView] = useState(readSharedView);
  const [patternId, setPatternId] = useState<PatternId>(initialView.patternId);
  const patternIdRef = useRef<PatternId>(patternId);
  patternIdRef.current = patternId;
  const desktop = useSyncExternalStore(subscribeToDesktop, () => desktopMedia.matches);
  const [desktopValues, setDesktopValues] = useState(true);
  const [compactValues, setCompactValues] = useState(false);
  const [labOpen, setLabOpen] = useState(false);
  const [guided, setGuided] = useState(false);
  useEffect(() => { if (!labOpen) setGuided(false); }, [labOpen]);
  const seriesBook = useRef<SeriesBook>({});
  const [discoveries, setDiscoveries] = useState<ReadonlySet<PatternId>>(() =>
    loadDiscoveries()
  );
  const markDiscovered = useCallback((id: PatternId) => {
    setDiscoveries((prev) => {
      if (prev.has(id)) return prev;
      const next = new Set(prev);
      next.add(id);
      saveDiscoveries(next);
      return next;
    });
  }, []);
  const [quizSolved, setQuizSolved] = useState<ReadonlySet<string>>(() =>
    loadSolvedQuiz()
  );
  const markQuizSolved = useCallback((questionId: string) => {
    setQuizSolved((prev) => {
      if (prev.has(questionId)) return prev;
      const next = new Set(prev);
      next.add(questionId);
      saveSolvedQuiz(next);
      return next;
    });
  }, []);
  const [learningNotes, setLearningNotes] = useState<LearningNotes>(() =>
    loadLearningNotes()
  );
  const saveNote = useCallback((id: PatternId, text: string) => {
    setLearningNotes((prev) => {
      const next: LearningNotes = { ...prev };
      if (text.trim().length > 0) {
        next[id] = text;
      } else {
        delete next[id];
      }
      saveLearningNotes(next);
      return next;
    });
  }, []);
  const [explored, setExplored] = useState<ReadonlySet<PatternId>>(() =>
    loadExploredModels(initialView.patternId)
  );
  const markExplored = useCallback((id: PatternId) => {
    setExplored((prev) => {
      if (prev.has(id)) return prev;
      const next = new Set(prev);
      next.add(id);
      saveExploredModels(next);
      return next;
    });
  }, []);
  const resetLearningProgress = useCallback(() => {
    clearLearningStorage();
    const initial = new Set<PatternId>([patternIdRef.current]);
    saveExploredModels(initial);
    setExplored(initial);
    setDiscoveries(new Set());
    setQuizSolved(new Set());
  }, []);
  useEffect(() => {
    markExplored(patternId);
  }, [patternId, markExplored]);
  const valuesOpen = desktop ? desktopValues : compactValues;
  const [section, setSection] = useState<LibrarySection>('models');
  const [showChart, setShowChart] = useState(false);
  const [viewShift, setViewShift] = useState(0);
  const [dockHeight, setDockHeight] = useState(58);
  const [spiralSettings, setSpiralSettings] = useState<SpiralSettings>(
    DEFAULT_SPIRAL_SETTINGS
  );
  const [helpOpen, setHelpOpen] = useState(false);
  const [allValues, setAllValues] = useState<AllPatternValues>(() => ({
    ...createDefaultValues(),
    [initialView.patternId]: initialView.values,
  }));
  const allValuesRef = useRef<AllPatternValues>(allValues);
  allValuesRef.current = allValues;
  const [paletteId, setPaletteId] = useState<PaletteId>(initialView.paletteId);
  const [worldColors, setWorldColors] = useState(initialView.worldColors === true);
  const worldColorsRef = useRef(worldColors);
  const [backdrop, setBackdrop] = useState(true);
  const paletteIdRef = useRef<PaletteId>(paletteId);
  paletteIdRef.current = paletteId;
  const [playing, setPlaying] = useState<boolean>(true);
  const [gridVisible, setGridVisible] = useState<boolean>(true);
  const [axesVisible, setAxesVisible] = useState<boolean>(false);
  const [showTangent, setShowTangent] = useState<boolean>(DEFAULT_ANALYSIS_2D.showTangent);
  const [animateTangent, setAnimateTangent] = useState<boolean>(DEFAULT_ANALYSIS_2D.animateTangent);
  const [tangentSpeed, setTangentSpeed] = useState<number>(DEFAULT_ANALYSIS_2D.tangentSpeed);
  const [showIntegral, setShowIntegral] = useState<boolean>(DEFAULT_ANALYSIS_2D.showIntegral);
  const [mapOpen, setMapOpen] = useState(false);
  const [sceneReady,setSceneReady] = useState(false);
  const [screen,setScreen]=useState(()=>filmId(window.location.hash));
  const selectFilm=(id?:string,time?:number,study=false,resume=false)=>{
    window.history.replaceState(null,'',id?filmHash(time,study,id)+(resume?'&weiter=1':''):'#/filme');
    setScreen(id);
  };
  const [filmOpen, setFilmOpen] = useState(() => isFilmHash(window.location.hash));
  /** Adresse des Modells, von dem aus der Film gestartet wurde */
  const filmReturn = useRef<string | null>(null);
  /** Aus dem Film geöffnetes Modell. Ein Schritt zurück im Verlauf liegt der Film. */
  const [filmModel, setFilmModel] = useState<PatternId | null>(null);
  const hashRef = useRef('');
  const [studioOpen, setStudioOpen] = useState(false);
  const [learnOpen, setLearnOpen] = useState(false);
  const [walk, setWalk] = useState<WalkId | null>(null);
  const walkOrigin = useRef<HTMLElement | null>(null);
  const mapDialog = useRef<HTMLDialogElement>(null);
  const learnDialog = useRef<HTMLDialogElement>(null);
  const [layerError, setLayerError] = useState('');
  // Keep manually pinned hints after hiding them, but load nothing before the first use.
  const [calloutState, setCalloutsVisible] = useState<boolean | undefined>(undefined);
  const [curveOpen, setCurveOpen] = useState(false);
  const [liveOn, setLiveOn] = useState(false);
  const toggleLive = useCallback(() => setLiveOn(on => !on), []);
  const closeLive = useCallback(() => setLiveOn(false), []);
  const defaultCallouts = supports2DAnalysis(patternId) && showIntegral;
  const calloutsVisible = calloutState ?? defaultCallouts;
  const [spiralGuideVisible, setSpiralGuideVisible] = useState<boolean>(false);
  const [wireframe, setWireframe] = useState<boolean>(DEFAULT_WIREFRAME);
  const [autoOrbit, setAutoOrbit] = useState<boolean>(true);
  const [modelMenuOpen, setModelMenuOpen] = useState<boolean>(false);
  const [bloomConfig, setBloomConfig] = useState<BloomConfig>({
    ...DEFAULT_BLOOM_CONFIG,
  });
  const [godRaysEnabled, setGodRaysEnabled] = useState<boolean>(true);
  const [godRayColorShift, setGodRayColorShift] = useState<boolean>(true);
  const [clippingConfig, setClippingConfig] = useState<ClippingConfig>({
    ...DEFAULT_CLIPPING_CONFIG,
  });
  const [measurement, setMeasurement] = useState<MeasurementResult>({
    active: false,
    pointCount: 0,
    distance: null,
    dx: null,
    dy: null,
    dz: null,
    radiusA: null,
    radiusB: null,
    angleDeg: null,
  });
  const [expandedTools, setExpandedTools] = useState(() => {
    try { return localStorage.getItem('phiraum.expandedTools') === '1'; }
    catch { return false; }
  });
  const toggleTools = () => {
    setExpandedTools(!expandedTools);
    try { localStorage.setItem('phiraum.expandedTools', expandedTools ? '0' : '1'); }
    catch { /* The toolbar still works for the current session. */ }
  };
  const [openMenu, setOpenMenu] = useState<MenuId | null>(null);
  // Werden nach ihrer Definition weiter unten gesetzt; die Hooks brauchen sie früher
  const selectPatternRef = useRef<
    (id: PatternId, updateUrl?: boolean, clearTour?: boolean, tourColor?: PaletteId) => void
  >(() => {});
  const sceneStatus = useSceneStatus();
  const { patternError } = sceneStatus;
  const {
    contextLost,
    webglError,
    setContextLost,
    setWebglError,
    setPatternError,
  } = sceneStatus;
  const {
    fullscreen,
    presenting: showRunning,
    presentation,
    setPresentation,
    toggleFullscreen,
    startPresentation,
    endPresentation,
    stepPresentation,
  } = usePresentation({
    patternIdRef,
    selectPatternRef,
    onStart: () => {
      setLabOpen(false);
      setModelMenuOpen(false);
      setOpenMenu(null);
    },
  });
  const {
    activeTour,
    setActiveTour,
    handleStartTour,
    handleStepTour,
    handleJumpTour,
    handleToggleTourAutoAdvance,
    handleExitTour,
  } = useTours({
    allValuesRef,
    setAllValues,
    controllerRef,
    selectPatternRef,
    onStart: () => {
      setLabOpen(false);
      setOpenMenu(null);
      setCompactValues(false);
      setModelMenuOpen(false);
    },
  });
  const [imageOptions, setImageOptions] = useState<ImageOptions>({
    longSide: 3840,
    transparent: false,
    labels: false,
  });
  const [bookmarkStore, setBookmarkStore] = useState<BookmarkStore>(() =>
    loadBookmarks()
  );
  const [soundEnabled, setSoundEnabled] = useState<boolean>(false);
  const [prefs, change] = useState(loadSound);
  const [storageError, setStorageError] = useState(false);
  const [soundReadout, setSoundReadout] = useState<string>('');
  const sonificationMode = prefs.mixes[prefs.selected].mode;
  const [pickedItem, setPickedItem] = useState<PickedItem | null>(null);
  const [pickSoundReadout, setPickSoundReadout] = useState<string>('');
  const [show3DFactorChart, setShow3DFactorChart] = useState<boolean>(false);
  const [factorChartMode, setFactorChartMode] =
    useState<FactorOverlayMode>('factors');
  const [bloomProgress, setBloomProgress] = useState<number>(1);
  const [bloomLoop, setBloomLoop] = useState<boolean>(false);
  const [bloomSpeed, setBloomSpeed] = useState<number>(1.0);
  const [spiralMode, setSpiralMode] = useState<SpiralMode>(0);
  const [stepExplain, setStepExplain] = useState<{
    seed: number;
    count: number;
    done: boolean;
  } | null>(null);
  // Auto-Orbit vor dem Erklärmodus, um ihn danach wiederherzustellen
  const orbitBeforeStepRef = useRef<boolean | null>(null);
  const [piStats, setPiStats] = useState<PiStats>({
    estimate: 0,
    total: 0,
    inside: 0,
    polygonN: 10,
  });
  const [piHistory, setPiHistory] = useState<PiHistoryPoint[]>([]);
  const [eqStats, setEqStats] = useState<Equation2DStats>({
    ...liveEquation2DStats,
  });
  const [customFormulas, setCustomFormulas] = useState<Record<CustomFormulaId, string>>(() => {
    const base: Record<CustomFormulaId, string> = {
      linear2d: getStoredCustomFormula('linear2d').expr,
      exponential2d: getStoredCustomFormula('exponential2d').expr,
      parabola2d: getStoredCustomFormula('parabola2d').expr,
      plotter2d: getStoredCustomFormula('plotter2d').expr,
    };
    if (initialView.formula && supportsCustomFormula(initialView.patternId)) {
      const targetId = initialView.patternId as CustomFormulaId;
      const parsed = parseMathFormula(initialView.formula);
      if (parsed.ok) {
        setStoredCustomFormula(targetId, initialView.formula, parsed.fn);
        base[targetId] = initialView.formula;
      }
    }
    return base;
  });
  const customFormulasRef = useRef(customFormulas);
  customFormulasRef.current = customFormulas;
  const [formulaError, setFormulaError] = useState<string | null>(null);
  const [favorites, setFavorites] = useState<PatternId[]>(() => loadFavorites());
  const [paletteOpen, setPaletteOpen] = useState<boolean>(false);
  const [dragHud, setDragHud] = useState<DragHudState | null>(null);

  const activePattern = PATTERN_MAP[patternId];
  const activeValues = allValues[patternId];
  const activePalette = PALETTES[paletteId];
  const is2D = is2DPattern(patternId);
  const has2DAnalysis = supports2DAnalysis(patternId);
  /** Vorführung und Film blenden alle Menüs aus */
  const presenting = showRunning || filmOpen;
  const leftColumnOpen = desktop && !walk && !presenting && (valuesOpen || labOpen);
  const reading = openMenu === 'info' && !presenting;
  const live = liveOn && hasLiveMath(patternId) && !walk && !activeTour && !stepExplain && !presenting && !mapOpen
    && !webglError && !contextLost && !patternError;
  const hasChart =
    patternId === 'fibonacci' ||
    (patternId === 'piArea' && (allValues.piArea.mode ?? 0) >= 0.5) ||
    patternId === 'primeCount' ||
    patternId === 'sieve' ||
    patternId === 'ulam' ||
    patternId === 'fibSphere' ||
    (hasTopicLiveChart(patternId) && !live);
  const { enabled: tasksEnabled } = useTasksEnabled();
  useEffect(() => { if (!tasksEnabled && !guided) setLabOpen(false); }, [tasksEnabled, guided]);
  // Unterrichtslink (#/pi?start=unterricht): Erklärung offen, Aufgaben eingeschaltet
  useEffect(() => {
    if (!/[?&]start=unterricht\b/.test(window.location.hash)) return;
    enableTasks();
    setOpenMenu('info');
  }, []);
  const canWalk = !activeTour && !stepExplain && !measurement.active && !webglError && !contextLost && !patternError;
  const canExperiment = tasksEnabled && canWalk;
  const spiralShown = spiralGuideVisible && supportsSpiralGuide(patternId);

  const mic = useMicrophone(patternId, allValuesRef, controllerRef);
  const { status: micStatus, start: startMic, stop: stopMic } = mic;
  const micInfo = micModel(patternId);
  // What the model shows right now: sliders plus microphone
  const shownValues =
    micStatus === 'on' ? { ...activeValues, ...mic.live.values } : activeValues;
  const formula = supportsCustomFormula(patternId)
    ? `f(x) = ${customFormulas[patternId as CustomFormulaId]}`
    : activePattern.formatFormula(shownValues);

  // Mount Three.js controller & lazy Web Audio synthesizer once
  useEffect(() => {
    const {
      patternId: initialPattern,
      paletteId: initialPalette,
      values,
    } = initialView;
    const synth = new AmbientSynth(
      {
        patternId: initialPattern,
        values,
        paletteId: initialPalette,
        playing: true,
      },
      setSoundReadout,
      () => {
        setSoundEnabled(false);
        setLayerError('Klang konnte nicht gestartet werden. Bitte erneut einschalten.');
      }
    );
    synth.locate = (id, source) => controllerRef.current?.locateSound(id, source);
    synthRef.current = synth;

    const container = mountRef.current;
    if (container) {
      try {
        const ctrl = new MathSceneController(
          container,
          initialPattern,
          values,
          initialPalette,
          true,
          {
            onContextLost: () => setContextLost(true),
            onContextRestored: () => setContextLost(false),
            onWebGLUnavailable: () => setWebglError(true),
            onPatternError: (id, kind) => setPatternError({ id, kind }),
            onProjectAnchors: (points) => {
              calloutsRef.current?.updateAnchors(points);
            },
            onBloomChange: (progress) => {
              setBloomProgress(progress);
            },
            onAudioFrame: () => synth.trackSources(),
            onOrbitPhase: (phase, rate) => synth.orbitPhase(phase, rate),
            onStepExplainChange: (state) => {
              synth.seedStep(state);
              setStepExplain(state);
            },
            onMeasurementChange: (result) => {
              setMeasurement(result);
            },
            onPiUpdate: (stats) => {
              setPiStats(stats);
              if (stats.total === 0) {
                setPiHistory([]);
              } else {
                setPiHistory((prev) => {
                  const next = [
                    ...prev,
                    { sample: stats.total, est: Number(stats.estimate.toFixed(5)) },
                  ];
                  return next.length > 90 ? next.slice(next.length - 90) : next;
                });
              }
            },
            on2DUpdate: (stats) => {
              setEqStats({ ...stats });
            },
            onDragStateChange: (state) => {
              setDragHud(state);
            },
            onPickItem: (item) => {
              setPickedItem(item);
              setPickSoundReadout('');
            },
            onPickFactorBar: (hit) => {
              void synthRef.current
                ?.previewPickSound({
                  kind: 'prime',
                  numericValue: hit.barValue,
                  gapOrDist: hit.isPrime ? 2 : 4,
                  isPrime: hit.isPrime,
                })
                .then((text) => {
                  if (text) {
                    setPickSoundReadout(
                      `${hit.mode === 'factors' ? 'Faktor' : 'Teiler'} ${hit.label} · ${text}`
                    );
                  }
                });
            },
            onInteractiveUpdate: (update) => {
              const pid = patternIdRef.current;
              if (update.values) {
                const merged = sanitizePatternValues(pid, {
                  ...allValuesRef.current[pid],
                  ...update.values,
                });
                allValuesRef.current = {
                  ...allValuesRef.current,
                  [pid]: merged,
                };
                setAllValues(allValuesRef.current);
                synthRef.current?.experiment(merged, PATTERN_MAP[pid].params);
              }
              if (update.customFormula !== undefined && supportsCustomFormula(pid)) {
                const targetId = pid as CustomFormulaId;
                setCustomFormulas((prev) => ({
                  ...prev,
                  [targetId]: update.customFormula!,
                }));
                setFormulaError(null);
              }
            },
          }
        );
        setBloomConfig(ctrl.getBloomConfig());
        controllerRef.current = ctrl;
        setSceneReady(true);
      } catch {
        setWebglError(true);
      }
    }

    return () => {
      if (tweenFrameRef.current !== null) {
        cancelAnimationFrame(tweenFrameRef.current);
        tweenFrameRef.current = null;
      }
      controllerRef.current?.dispose();
      controllerRef.current = null;
      synthRef.current?.dispose();
      synthRef.current = null;
    };
  }, [initialView]);

  useEffect(() => {
    synthRef.current?.setScenePaused(mapOpen || studioOpen || learnOpen || filmOpen || contextLost || webglError || Boolean(patternError));
  }, [mapOpen, studioOpen, learnOpen, filmOpen, contextLost, webglError, patternError]);

  // Mount layers after the controller effect has populated controllerRef.
  const [particlesVisible, handleToggleParticles] = useSceneLayer(controllerRef, 'particles', setLayerError);
  const [quantumWebEnabled, handleToggleQuantumWeb] = useSceneLayer(controllerRef, 'quantumStorm', setLayerError, true);

  const guideLab = useCallback((handle: string | null) => {
    controllerRef.current?.setGuidedHandle(handle);
  }, []);

  const updateAnchors = useCallback((points: Array<[number, number, number]>) => {
    controllerRef.current?.setCalloutAnchors(points);
  }, []);

  // Center the model in the space next to the left column
  useEffect(() => {
    const update = () => {
      const width = window.innerWidth;
      const shift =
        leftColumnOpen && !reading && width >= COLUMN_MIN
          ? Math.round(Math.min(labOpen ? 184 : 158, width * 0.17))
          : 0;
      const beside = live && !reading && (width >= COLUMN_MIN || window.innerHeight <= 480) ? 164 : 0;
      setViewShift(shift - beside);
      controllerRef.current?.setViewShift(shift - beside);
    };
    update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, [leftColumnOpen, labOpen, reading, live]);

  // Die Karte der Reise liegt oben: Das Modell rückt darunter
  const tourActive = Boolean(activeTour);
  useEffect(() => {
    const panelBelow = live && window.innerWidth < 768 && window.innerHeight > 480;
    controllerRef.current?.setInset(tourActive ? 1 : panelBelow ? -1 : 0);
    if (!tourActive) controllerRef.current?.setJourney(null);
  }, [tourActive, live]);

  // Vorführung: durch das Drahtgitter fliegen. Bei kurzem Wechsel zügiger,
  // damit der Durchflug vor dem nächsten Modell fertig ist.
  const flightSeconds = showRunning && presentation.flight ? (presentation.seconds === 10 ? 10 : 12) : 0;
  useEffect(() => {
    controllerRef.current?.setFlight(flightSeconds);
  }, [flightSeconds, sceneReady]);

  const handleToggleSound = useCallback(() => {
    const target = !soundEnabled;
    // The microphone would hear the app itself
    if (target) stopMic();
    setSoundEnabled(target);
    void synthRef.current?.setEnabled(target);
  }, [soundEnabled, stopMic]);

  const handleStartMic = useCallback(() => {
    if (soundEnabled) handleToggleSound();
    startMic();
  }, [soundEnabled, handleToggleSound, startMic]);

  useEffect(() => {
    synthRef.current?.applyProfile(prefs.mixes[prefs.selected], prefs.volume);
    const save = () => {
      try {
        localStorage.setItem(storageKey, JSON.stringify(prefs));
        setStorageError(false);
      } catch { setStorageError(true); }
    };
    const timer = window.setTimeout(save, 250);
    window.addEventListener('pagehide', save);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('pagehide', save);
    };
  }, [prefs]);

  const handlePlayPickedSound = useCallback(async (item: PickedItem) => {
    if (!synthRef.current) return;
    const text = await synthRef.current.previewPickSound({
      position: item.position,
      kind: item.kind,
      numericValue: item.numericValue,
      gapOrDist: item.gapOrDist,
      isPrime: item.isPrime,
    });
    if (text) setPickSoundReadout(text);
  }, []);

  useEffect(() => {
    const ctrl = controllerRef.current;
    if (!ctrl) return;
    if (
      show3DFactorChart &&
      pickedItem &&
      pickedItem.numericValue !== undefined &&
      pickedItem.numericValue >= 2 &&
      !reading &&
      !presenting &&
      !webglError &&
      !contextLost
    ) {
      ctrl.setFactorOverlay({
        position: pickedItem.position,
        value: pickedItem.numericValue,
        mode: factorChartMode,
        accentHex: activePalette.accentHex,
      });
    } else {
      ctrl.setFactorOverlay(null);
    }
  }, [
    show3DFactorChart,
    factorChartMode,
    pickedItem,
    activePalette.accentHex,
    reading,
    presenting,
    webglError,
    contextLost,
  ]);

  useEffect(() => {
    controllerRef.current?.setMapOpen(mapOpen || studioOpen || learnOpen || (filmOpen && !screen));
  }, [mapOpen, studioOpen, learnOpen, filmOpen, screen, sceneReady]);

  useLayoutEffect(() => {
    const dialog = mapDialog.current;
    if (!mapOpen || !dialog) return;
    const origin = document.activeElement;
    dialog.showModal();
    return () => {
      dialog.close();
      if (!learnDialog.current?.open && origin instanceof HTMLElement && origin.isConnected) {
        origin.focus({ preventScroll: true });
      }
    };
  }, [mapOpen]);

  useLayoutEffect(() => {
    const dialog = learnDialog.current;
    if (!learnOpen || !dialog) return;
    const origin = document.activeElement;
    dialog.showModal();
    return () => {
      dialog.close();
      if (!mapDialog.current?.open && origin instanceof HTMLElement && origin.isConnected) {
        origin.focus({ preventScroll: true });
      }
    };
  }, [learnOpen]);

  const openMap = () => setMapOpen(true);
  const closeMap = () => setMapOpen(false);
  const openLearn = useCallback(() => {
    setOpenMenu(null);
    setModelMenuOpen(false);
    setPaletteOpen(false);
    setLearnOpen(true);
  }, []);
  const closeLearn = useCallback(() => setLearnOpen(false), []);

  const closeMenu = useCallback(() => setOpenMenu(null), []);

  const toggleValues = useCallback(() => {
    setLabOpen(false);
    const change = desktop ? setDesktopValues : setCompactValues;
    change((prev) => modelMenuOpen || !prev);
    setModelMenuOpen(false);
    setOpenMenu(null);
  }, [desktop, modelMenuOpen]);

  const openSection = useCallback((next: LibrarySection) => {
    setLabOpen(false);
    setSection(next);
    setModelMenuOpen(!modelMenuOpen || next !== section);
    setCompactValues(false);
    setOpenMenu(null);
  }, [modelMenuOpen, section]);

  const closeModelMenu = useCallback(() => setModelMenuOpen(false), []);

  const toggleModelMenu = useCallback(() => {
    if (modelMenuOpen) setModelMenuOpen(false);
    else openSection('models');
  }, [modelMenuOpen, openSection]);

  const toggleMenu = useCallback((id: MenuId) => {
    setCurveOpen(false);
    setOpenMenu((prev) => (prev === id ? null : id));
    setModelMenuOpen(false);
    setCompactValues(false);
  }, []);

  const showShortcuts = useCallback(() => {
    setOpenMenu(null);
    setHelpOpen(true);
  }, []);

  const cancelTween = useCallback(() => {
    if (tweenFrameRef.current !== null) {
      cancelAnimationFrame(tweenFrameRef.current);
      tweenFrameRef.current = null;
    }
  }, []);

  const tweenPatternValues = useCallback(
    (
      targetPatternId: PatternId,
      targetVals: Record<string, number>,
      durationMs = 600
    ) => {
      cancelTween();
      const patternDef = PATTERN_MAP[targetPatternId];
      const startVals: Record<string, number> = {
        ...allValuesRef.current[targetPatternId],
      };
      const goalVals: Record<string, number> = sanitizePatternValues(targetPatternId, {
        ...startVals,
        ...targetVals,
      });

      const prefersReduced =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      const applyNow = (vals: Record<string, number>) => {
        allValuesRef.current = { ...allValuesRef.current, [targetPatternId]: vals };
        setAllValues((prev) => ({ ...prev, [targetPatternId]: vals }));
        controllerRef.current?.updateValues(vals);
        synthRef.current?.updateState({ values: vals });
      };

      if (prefersReduced || durationMs <= 0) {
        applyNow(goalVals);
        return;
      }

      // Detect strictly integer-stepped parameters so geometry counts step cleanly
      const integerKeys = new Set(
        patternDef.params
          .filter((p) => (p.decimals ?? 0) <= 0 && Math.abs(p.step) >= 1)
          .map((p) => p.key)
      );

      const keys = Object.keys(goalVals).filter((k) => {
        const s = startVals[k];
        const g = goalVals[k];
        return typeof s === 'number' && typeof g === 'number' && Math.abs(g - s) > 1e-6;
      });

      if (keys.length === 0) {
        applyNow(goalVals);
        return;
      }

      const startTime = performance.now();
      let lastSignature = '';

      const step = (now: number) => {
        const t = Math.min(1, Math.max(0, (now - startTime) / durationMs));
        if (t >= 1) {
          tweenFrameRef.current = null;
          applyNow(goalVals);
          return;
        }

        // Smooth cubic ease-out for silky deceleration into exact target values
        const eased = 1 - Math.pow(1 - t, 3);
        const nextVals: Record<string, number> = { ...startVals };
        let sig = '';

        for (const k of keys) {
          const s = startVals[k];
          const g = goalVals[k];
          const raw = s + (g - s) * eased;
          const val = integerKeys.has(k) ? Math.round(raw) : Number(raw.toFixed(5));
          nextVals[k] = val;
          sig += `${k}:${val}|`;
        }

        if (sig !== lastSignature) {
          lastSignature = sig;
          applyNow(nextVals);
        }

        tweenFrameRef.current = requestAnimationFrame(step);
      };

      tweenFrameRef.current = requestAnimationFrame(step);
    },
    [cancelTween]
  );

  const handleSelectPattern = useCallback(
    (id: PatternId, updateUrl = true, clearTour = true, tourColor?: PaletteId) => {
      setWalk(null);
      const nextPalette = worldColorsRef.current
        ? tourColor ?? worldFor(id).paletteId
        : paletteIdRef.current;
      setLabOpen(false);
      cancelTween();
      if (clearTour) setActiveTour(null);
      if (updateUrl && id !== patternIdRef.current) {
        const entry = (target: PatternId) =>
          buildHash({
            patternId: target,
            values: allValuesRef.current[target],
            paletteId: target === id ? nextPalette : paletteIdRef.current,
            worldColors: worldColorsRef.current,
            formula: supportsCustomFormula(target)
              ? customFormulasRef.current[target as CustomFormulaId]
              : undefined,
          });
        // Store the latest slider values in the entry we are leaving
        window.history.replaceState(null, '', entry(patternIdRef.current));
        window.history.pushState(null, '', entry(id));
      }
      setFormulaError(null);
      if (is2DPattern(id)) {
        setOpenMenu((prev) =>
          prev === 'clip' || prev === 'camera' ? null : prev
        );
      }
      if (id !== patternIdRef.current) setPatternError(null);
      patternIdRef.current = id;
      setPatternId(id);
      const currentVals = allValuesRef.current[id];
      if (id === 'piArea') {
        setPiHistory([]);
        setPiStats({
          estimate: 0,
          total: 0,
          inside: 0,
          polygonN: 64,
        });
      }
      paletteIdRef.current = nextPalette;
      setPaletteId(nextPalette);
      controllerRef.current?.setPattern(id, currentVals, nextPalette);
      synthRef.current?.updateState({ patternId: id, values: currentVals, paletteId: nextPalette });
    },
    [cancelTween, setActiveTour, setPatternError]
  );

  // Ein gemeinsamer Stand für Regler, Formel, Geometrie und Ton. Keine
  // Seiteneffekte in React-State-Updatern, die mehrfach laufen können.
  const handleChangeValues = useCallback(
    (changes: Record<string, number>) => {
      if (patternIdRef.current !== patternId) return;
      cancelTween();
      const previous = allValuesRef.current[patternId];
      const next = sanitizePatternValues(patternId, { ...previous, ...changes });
      if (Object.keys(changes).every((key) => previous[key] === next[key])) return;

      if (
        (patternId === 'linear2d' && ('slope' in changes || 'intercept' in changes)) ||
        (patternId === 'exponential2d' && ('initial' in changes || 'rate' in changes)) ||
        (patternId === 'parabola2d' && ('a' in changes || 'h' in changes || 'k' in changes))
      ) {
        const expr =
          patternId === 'linear2d'
            ? formatLinearFormula(next.slope, next.intercept)
            : patternId === 'exponential2d'
              ? formatExponentialFormula(next.initial, next.rate)
              : formatParabolaFormula(next.a, next.h, next.k);
        const parsed = parseMathFormula(expr);
        if (parsed.ok) {
          setStoredCustomFormula(patternId, expr, parsed.fn);
          setCustomFormulas((f) => ({ ...f, [patternId]: expr }));
          setFormulaError(null);
        }
      }

      allValuesRef.current = { ...allValuesRef.current, [patternId]: next };
      setAllValues(allValuesRef.current);
      controllerRef.current?.updateValues(next);
      synthRef.current?.experiment(next, PATTERN_MAP[patternId].params);
    },
    [cancelTween, patternId]
  );

  const handleChangeFormula = useCallback(
    (expr: string) => {
      if (!supportsCustomFormula(patternId)) return;
      const targetId = patternId as CustomFormulaId;
      setCustomFormulas((prev) => ({ ...prev, [targetId]: expr }));
      const parsed = parseMathFormula(expr);
      if (parsed.ok) {
        setFormulaError(null);
        setStoredCustomFormula(targetId, expr, parsed.fn);
        controllerRef.current?.refreshActiveGeometry();
      } else {
        setFormulaError(parsed.error);
      }
    },
    [patternId]
  );

  const handleSelectFormulaPreset = useCallback(
    (expr: string) => {
      if (!supportsCustomFormula(patternId)) return;
      const targetId = patternId as CustomFormulaId;
      setCustomFormulas((prev) => ({ ...prev, [targetId]: expr }));
      const parsed = parseMathFormula(expr);
      if (parsed.ok) {
        setFormulaError(null);
        setStoredCustomFormula(targetId, expr, parsed.fn);
        controllerRef.current?.reset2DGrowth();
      }
    },
    [patternId]
  );

  const handleResetGrowth = useCallback(() => {
    controllerRef.current?.reset2DGrowth();
  }, []);

  const handleApplyFourierPreset = useCallback(
    (preset: FourierPreset) => {
      const nextFourier: Record<string, number> = { ...allValuesRef.current.fourier, terms: 0 };
      preset.harmonics.forEach((amp, idx) => {
        nextFourier[`h${idx + 1}`] = amp;
      });
      tweenPatternValues('fourier', nextFourier, 540);
    },
    [tweenPatternValues]
  );

  const handleResetValues = useCallback(() => {
    const defaults = sanitizePatternValues(patternId);
    if (patternId === 'piArea') {
      controllerRef.current?.resetPi();
      setPiHistory([]);
    }
    if (patternId === 'linear2d') {
      const expr = formatLinearFormula(defaults.slope, defaults.intercept);
      const parsed = parseMathFormula(expr);
      if (parsed.ok) {
        setStoredCustomFormula('linear2d', expr, parsed.fn);
        setCustomFormulas((f) => ({ ...f, linear2d: expr }));
      }
      setFormulaError(null);
      controllerRef.current?.reset2DGrowth();
    } else if (patternId === 'exponential2d') {
      const expr = formatExponentialFormula(defaults.initial, defaults.rate);
      const parsed = parseMathFormula(expr);
      if (parsed.ok) {
        setStoredCustomFormula('exponential2d', expr, parsed.fn);
        setCustomFormulas((f) => ({ ...f, exponential2d: expr }));
      }
      setFormulaError(null);
      controllerRef.current?.reset2DGrowth();
    } else if (patternId === 'parabola2d') {
      const expr = formatParabolaFormula(defaults.a, defaults.h, defaults.k);
      const parsed = parseMathFormula(expr);
      if (parsed.ok) {
        setStoredCustomFormula('parabola2d', expr, parsed.fn);
        setCustomFormulas((f) => ({ ...f, parabola2d: expr }));
      }
      setFormulaError(null);
      controllerRef.current?.reset2DGrowth();
    } else if (patternId === 'plotter2d') {
      const expr = '0.2*x^3 - 1.2*x + 0.5';
      const parsed = parseMathFormula(expr);
      if (parsed.ok) {
        setStoredCustomFormula('plotter2d', expr, parsed.fn);
        setCustomFormulas((f) => ({ ...f, plotter2d: expr }));
      }
      setFormulaError(null);
      controllerRef.current?.reset2DGrowth();
    }
    tweenPatternValues(patternId, defaults, 480);
  }, [patternId, tweenPatternValues]);

  const undoApply = useCallback(
    (id: PatternId, target: Record<string, number>) =>
      tweenPatternValues(id, target, 260),
    [tweenPatternValues]
  );

  const handleResetPi = useCallback(() => {
    controllerRef.current?.resetPi();
    setPiHistory([]);
  }, []);

  const handleSaveBookmark = useCallback(
    (name: string) => {
      const entry: ParamBookmark = {
        id: createBookmarkId(),
        patternId,
        name,
        values: { ...allValuesRef.current[patternId] },
        createdAt: Date.now(),
      };
      setBookmarkStore((prev) => {
        const list = prev[patternId] ?? [];
        const next: BookmarkStore = { ...prev, [patternId]: [entry, ...list] };
        saveBookmarks(next);
        return next;
      });
    },
    [patternId]
  );

  const handleLoadBookmark = useCallback(
    (bookmark: ParamBookmark) => {
      tweenPatternValues(patternId, bookmark.values, 620);
    },
    [patternId, tweenPatternValues]
  );

  const handleDeleteBookmark = useCallback(
    (bookmarkId: string) => {
      setBookmarkStore((prev) => {
        const list = prev[patternId] ?? [];
        const next: BookmarkStore = {
          ...prev,
          [patternId]: list.filter((item) => item.id !== bookmarkId),
        };
        saveBookmarks(next);
        return next;
      });
    },
    [patternId]
  );

  const handleSelectPalette = useCallback((id: PaletteId, automatic = false) => {
    worldColorsRef.current = automatic;
    setWorldColors(automatic);
    paletteIdRef.current = id;
    setPaletteId(id);
    controllerRef.current?.setPalette(id);
    synthRef.current?.updateState({ paletteId: id });
  }, []);

  // Browser back/forward and hand-edited URLs
  useEffect(() => {
    const onPopState = () => {
      setStudioOpen(false);
      setMapOpen(false);
      setFilmModel(null);
      const toFilm = isFilmHash(window.location.hash);
      setScreen(filmId(window.location.hash));setFilmOpen(toFilm);
      if (toFilm) {setLabOpen(false);setOpenMenu(null);setModelMenuOpen(false);return;}
      // Zurück aus dem Film: Modell, Werte und Reise sind noch da,
      // außer wenn unterwegs ein anderes Modell offen war
      const back = filmReturn.current;
      filmReturn.current = null;
      if (back === window.location.hash && back === hashRef.current) return;
      const view = readSharedView();
      worldColorsRef.current = view.worldColors === true;
      setWorldColors(worldColorsRef.current);
      paletteIdRef.current = view.paletteId;
      allValuesRef.current = {
        ...allValuesRef.current,
        [view.patternId]: view.values,
      };
      setAllValues(allValuesRef.current);
      if (view.formula && supportsCustomFormula(view.patternId)) {
        const targetId = view.patternId as CustomFormulaId;
        const parsed = parseMathFormula(view.formula);
        if (parsed.ok) {
          setStoredCustomFormula(targetId, view.formula, parsed.fn);
          setCustomFormulas((prev) => ({
            ...prev,
            [targetId]: view.formula!,
          }));
        }
      }
      handleSelectPattern(view.patternId, false);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [handleSelectPattern]);

  const scenery = {
    worldColors,
    toggleColors: () => handleSelectPalette(worldColors ? paletteId : worldFor(patternId).paletteId, !worldColors),
    backdrop,
    toggleBackdrop: () => {
      controllerRef.current?.setBackdropVisible(!backdrop);
      setBackdrop(!backdrop);
    },
  };

  const hash = useMemo(() => buildHash({
    patternId,
    values: activeValues,
    paletteId,
    worldColors,
    formula: supportsCustomFormula(patternId)
      ? customFormulas[patternId as CustomFormulaId]
      : undefined,
  }), [patternId, activeValues, paletteId, worldColors, customFormulas]);

  hashRef.current = hash;

  // Keep the address bar current without filling the browser history
  useEffect(() => {
    if (filmOpen) return;
    if (!window.location.hash && hash === `#/${DEFAULT_PATTERN}`) return;
    const timer = window.setTimeout(() => {
      if (window.location.hash !== hash) {
        window.history.replaceState(null, '', hash);
      }
    }, 300);
    return () => window.clearTimeout(timer);
  }, [hash, filmOpen]);

  const openFilm = useCallback(() => {
    setLabOpen(false);
    setOpenMenu(null);
    setModelMenuOpen(false);
    setPaletteOpen(false);
    window.history.replaceState(null, '', hash);
    window.history.pushState(null, '', '#/filme');setScreen(undefined);
    filmReturn.current = hash;
    setFilmOpen(true);
  }, [hash]);
  const closeFilm = useCallback(() => {
    // Über einen Link geöffnet gibt es kein Modell, zu dem „Zurück“ führen könnte
    if (filmReturn.current) window.history.back();
    else setFilmOpen(false);
  }, []);
  const openFilmModel = useCallback((id: PatternId, time: number, lesson=false, study=false) => {
    // Der Eintrag des Films merkt sich die Stelle, „Zurück“ führt genau dorthin
    window.history.replaceState(null, '', filmHash(time,study,screen));
    handleSelectPattern(id, false);
    window.history.pushState(null, '', buildHash({
      patternId: id,
      values: allValuesRef.current[id],
      paletteId: paletteIdRef.current,
      worldColors: worldColorsRef.current,
    }));
    setFilmModel(id);
    if(lesson){setGuided(true);setLabOpen(true);}
    setFilmOpen(false);
  }, [handleSelectPattern,screen]);
  useEffect(() => {
    if (filmModel && filmModel !== patternId) setFilmModel(null);
  }, [filmModel, patternId]);
  const filmWasOpen = useRef(filmOpen);
  useEffect(() => {
    if (filmWasOpen.current && !filmOpen) {
      (document.getElementById('phi-film-return') ?? document.getElementById('phi-learning-trigger'))
        ?.focus({ preventScroll: true });
    }
    filmWasOpen.current = filmOpen;
  }, [filmOpen]);

  const handleSaveImage = async () => {
    const controller = controllerRef.current;
    if (!controller) throw new Error('Keine 3D-Ansicht');
    const { longSide, transparent, labels } = imageOptions;
    // Same task for both, so labels and model show the same moment
    const overlays = labels ? snapshotOverlays() : [];
    const image = controller.captureImage(longSide, transparent);
    if (labels) {
      // The image centers the model, the labels follow
      await paintOverlays(image, overlays, -controller.getViewShift());
      await paintOverlays(image, [
        captionPainter(activePattern.title, formula, activePalette.accentHex),
      ]);
    }
    await downloadCanvas(image, imageFileName(activePattern, shownValues));
  };

  selectPatternRef.current = handleSelectPattern;

  const handleTogglePlaying = useCallback(() => {
    setPlaying((prev) => {
      const next = !prev;
      controllerRef.current?.setPlaying(next);
      synthRef.current?.updateState({ playing: next });
      return next;
    });
  }, []);

  const handleToggleGrid = useCallback(() => {
    setGridVisible((prev) => {
      const next = !prev;
      controllerRef.current?.setGridVisible(next);
      return next;
    });
  }, []);

  const handleToggleAxes = useCallback(() => {
    setAxesVisible((prev) => {
      const next = !prev;
      controllerRef.current?.setAxesVisible(next);
      return next;
    });
  }, []);

  const handleToggleTangent = useCallback(() => {
    setShowTangent((prev) => {
      const next = !prev;
      controllerRef.current?.setAnalysis2D({ showTangent: next });
      return next;
    });
  }, []);

  const handleToggleAnimateTangent = useCallback(() => {
    setAnimateTangent((prev) => {
      const next = !prev;
      controllerRef.current?.setAnalysis2D({ animateTangent: next });
      return next;
    });
  }, []);

  const handleChangeTangentSpeed = useCallback((next: number) => {
    const clamped = Math.max(0.2, Math.min(3.0, Math.round(next * 10) / 10));
    setTangentSpeed(clamped);
    controllerRef.current?.setAnalysis2D({ tangentSpeed: clamped });
  }, []);

  const handleToggleIntegral = useCallback(() => {
    setShowIntegral((prev) => {
      const next = !prev;
      controllerRef.current?.setAnalysis2D({ showIntegral: next });
      return next;
    });
  }, []);

  const handleToggleWireframe = useCallback(() => {
    setWireframe((prev) => {
      const next = !prev;
      controllerRef.current?.setWireframe(next);
      return next;
    });
  }, []);

  const handleChangeClippingConfig = useCallback((next: ClippingConfig) => {
    setClippingConfig(next);
    controllerRef.current?.setClippingConfig(next);
  }, []);

  const handleToggleClipping = useCallback(() => {
    setClippingConfig((prev) => {
      const next = { ...prev, enabled: !prev.enabled };
      controllerRef.current?.setClippingConfig(next);
      return next;
    });
  }, []);

  const handleChangeBloomConfig = useCallback((next: BloomConfig) => {
    setBloomConfig(next);
    controllerRef.current?.setBloomConfig(next);
  }, []);

  const handleToggleGlow = useCallback(
    () =>
      handleChangeBloomConfig({ ...bloomConfig, enabled: !bloomConfig.enabled }),
    [bloomConfig, handleChangeBloomConfig]
  );

  const handleToggleGodRays = useCallback(() => {
    setGodRaysEnabled((prev) => {
      const next = !prev;
      controllerRef.current?.setGodRaysEnabled(next);
      return next;
    });
  }, []);

  const handleToggleGodRayColorShift = useCallback(() => {
    setGodRayColorShift((prev) => {
      const next = !prev;
      controllerRef.current?.setGodRayColorShift(next);
      return next;
    });
  }, []);

  const handleToggleAutoOrbit = useCallback(() => {
    setAutoOrbit((prev) => {
      const next = !prev;
      controllerRef.current?.setAutoOrbit(next);
      return next;
    });
  }, []);

  const handleResetCamera = useCallback(() => {
    controllerRef.current?.resetCamera();
  }, []);

  const handleApplyCameraPreset = useCallback((preset: CameraPreset) => {
    controllerRef.current?.applyCameraPreset(preset);
  }, []);

  const handleFocusAnchor = useCallback((anchor: [number, number, number]) => {
    controllerRef.current?.focusLocalPoint(anchor);
  }, []);

  const handleToggleMeasure = useCallback(() => {
    setLabOpen(false);
    setMeasurement((prev) => {
      const nextActive = !prev.active;
      controllerRef.current?.setMeasureEnabled(nextActive);
      return { ...prev, active: nextActive };
    });
  }, []);

  const handleClearMeasurement = useCallback(() => {
    controllerRef.current?.clearMeasurement();
  }, []);

  const handleToggleCallouts = useCallback(() => {
    setCalloutsVisible((prev) => !(prev ?? defaultCallouts));
  }, [defaultCallouts]);

  const handleToggleSpiral = useCallback(() => {
    setSpiralGuideVisible((prev) => !prev);
  }, []);

  const handleToggleFavorite = useCallback((id: PatternId) => {
    setFavorites((prev) => {
      const next = toggleFavoriteId(prev, id);
      saveFavorites(next);
      return next;
    });
  }, []);

  const toggleCommandPalette = useCallback(() => {
    setOpenMenu(null);
    setModelMenuOpen(false);
    setCompactValues(false);
    setPaletteOpen((prev) => !prev);
  }, []);

  const closeAllMenus = useCallback(() => {
    if (!openMenu && !paletteOpen) setLabOpen(false);
    setOpenMenu(null);
    setModelMenuOpen(false);
    setPaletteOpen(false);
    setCompactValues(false);
  }, [openMenu, paletteOpen]);

  const commandActions = useMemo<CommandAction[]>(
    () =>
      buildCommandActions(
        {
          playing,
          soundEnabled,
          is2D,
          has2DAnalysis,
          showTangent,
          showIntegral,
          wireframe,
          axesVisible,
          clippingEnabled: clippingConfig.enabled,
          autoOrbit,
          measuring: measurement.active,
          glowEnabled: bloomConfig.enabled,
          calloutsVisible,
          valuesOpen,
        },
        {
          handleTogglePlaying,
          handleToggleSound,
          handleResetCamera,
          handleResetGrowth,
          handleToggleTangent,
          handleToggleIntegral,
          handleToggleWireframe,
          handleToggleAxes,
          handleToggleClipping,
          handleToggleAutoOrbit,
          handleToggleMeasure,
          handleToggleGlow,
          handleToggleCallouts,
          toggleValues,
          toggleModelMenu,
          openLearn,
          openFilm,
          showShortcuts,
        }
      ),
    [
      openFilm,
      autoOrbit,
      axesVisible,
      bloomConfig.enabled,
      calloutsVisible,
      clippingConfig.enabled,
      handleResetCamera,
      handleResetGrowth,
      handleToggleAutoOrbit,
      handleToggleAxes,
      handleToggleCallouts,
      handleToggleClipping,
      handleToggleGlow,
      handleToggleIntegral,
      handleToggleMeasure,
      handleTogglePlaying,
      handleToggleSound,
      handleToggleTangent,
      handleToggleWireframe,
      has2DAnalysis,
      is2D,
      measurement.active,
      openLearn,
      playing,
      showIntegral,
      showShortcuts,
      showTangent,
      soundEnabled,
      toggleModelMenu,
      toggleValues,
      valuesOpen,
      wireframe,
    ]
  );

  const activeValuesRef = useRef(activeValues);
  activeValuesRef.current = activeValues;
  const paramAnimation = useParamAnimation(
    patternId,
    activePattern.params,
    activeValuesRef,
    handleChangeValues
  );
  const valueHistory = useValueHistory(
    patternId,
    activeValues,
    undoApply,
    paramAnimation.animated.size > 0
  );

  // Wer einen Regler selbst bewegt, hält dessen Pendeln an
  const handleUserChangeValue = useCallback(
    (key: string, value: number) => {
      paramAnimation.stop(key);
      handleChangeValues({ [key]: value });
    },
    [paramAnimation.stop, handleChangeValues]
  );
  const handleSetProbeFromPick = useCallback(
    (n: number) => {
      handleUserChangeValue('probe', n);
    },
    [handleUserChangeValue]
  );
  // Wertsprünge (Rückgängig, Zurücksetzen, Lesezeichen) beenden das Pendeln,
  // sonst überschreibt es den neuen Wert sofort wieder
  const { stopAll: stopParamAnimation } = paramAnimation;
  const closeLab = () => {
    setLabOpen(false);
    document.getElementById('lab-trigger')?.focus({ preventScroll: true });
  };
  const toggleLab = () => {
    if (labOpen) return closeLab();
    cancelTween();
    stopParamAnimation();
    if (micStatus !== 'off') {
      stopMic();
      controllerRef.current?.updateValues(activeValues);
    }
    setOpenMenu(null);
    setModelMenuOpen(false);
    setCompactValues(false);
    setLabOpen(true);
  };
  const applyExperiment = (changes: Record<string, number>, savedFormula?: string) => {
    const previous = allValuesRef.current[patternId];
    handleChangeValues(changes);
    // Ein eigener Funktionsausdruck kann von den Reglern abweichen, auch
    // wenn der Zahlenwert bereits am Startpunkt des Versuchs steht.
    if (savedFormula !== undefined) handleChangeFormula(savedFormula);
    else if (previous === allValuesRef.current[patternId]) {
      if (patternId === 'linear2d') handleChangeFormula(formatLinearFormula(previous.slope, previous.intercept));
      if (patternId === 'exponential2d') handleChangeFormula(formatExponentialFormula(previous.initial, previous.rate));
      if (patternId === 'parabola2d') handleChangeFormula(formatParabolaFormula(previous.a, previous.h, previous.k));
    }
    if (is2D) handleResetGrowth();
  };
  // Wait for the selected model before applying its controls and formula.
  const pendingStudio = useRef<{id:PatternId; values:Record<string,number>} | null>(null);
  useLayoutEffect(() => {
    const pending = pendingStudio.current;
    if (studioOpen || !pending || pending.id !== patternId) return;
    pendingStudio.current = null;
    applyExperiment(pending.values, patternId === 'plotter2d' ? 'sin(x)' : undefined);
  }, [studioOpen, patternId, applyExperiment]);

  const undoValues = useCallback(() => {
    stopParamAnimation();
    valueHistory.undo();
  }, [stopParamAnimation, valueHistory]);
  const redoValues = useCallback(() => {
    stopParamAnimation();
    valueHistory.redo();
  }, [stopParamAnimation, valueHistory]);

  useAppShortcuts({
    undoValues,
    redoValues,
    helpOpen,
    paletteOpen,
    patternId,
    presenting,
    endPresentation,
    startPresentation,
    stepPresentation,
    toggleFullscreen,
    handleResetCamera,
    handleApplyCameraPreset,
    handleToggleAutoOrbit,
    handleToggleCallouts,
    handleToggleClipping,
    handleToggleMeasure,
    handleToggleGlow,
    handleToggleParticles,
    handleTogglePlaying,
    handleToggleSound,
    handleToggleSpiral,
    handleToggleAxes,
    handleToggleTangent,
    handleToggleIntegral,
    handleToggleWireframe,
    showShortcuts,
    toggleCommandPalette,
    toggleModelMenu,
    openLearn,
    toggleValues,
    closeMenus: closeAllMenus,
  });

  const handleChangeBloomProgress = useCallback((progress: number) => {
    setBloomProgress(progress);
    controllerRef.current?.setBloomProgress(progress);
  }, []);

  const handleReplayBloom = useCallback(() => {
    setBloomProgress(0);
    if (!playing) {
      setPlaying(true);
      controllerRef.current?.setPlaying(true);
      synthRef.current?.updateState({ playing: true });
    }
    controllerRef.current?.replayBloom();
  }, [playing]);

  const handleToggleBloomLoop = useCallback(() => {
    setBloomLoop((prev) => {
      const next = !prev;
      controllerRef.current?.setBloomLoop(next);
      return next;
    });
  }, []);

  const handleChangeSpiralMode = useCallback((mode: SpiralMode) => {
    setSpiralMode(mode);
    controllerRef.current?.setSpiralMode(mode);
  }, []);

  const handleStartStepExplain = useCallback(() => {
    const controller = controllerRef.current;
    if (!controller?.setStepExplain(true)) return;
    if (orbitBeforeStepRef.current === null) {
      orbitBeforeStepRef.current = autoOrbit;
    }
    // Spiralfarben würden die Reihenfolge der Samen überdecken
    setSpiralMode(0);
    controller.setSpiralMode(0);
    setAutoOrbit(false);
    controller.setAutoOrbit(false);
    if (!playing) {
      setPlaying(true);
      controller.setPlaying(true);
      synthRef.current?.updateState({ playing: true });
    }
    controller.applyCameraPreset('top');
  }, [autoOrbit, playing]);

  const previewStep = useCallback((id: WalkId, values: Record<string, number>, notes: number[]) => {
    if (patternIdRef.current !== id) return;
    controllerRef.current?.showExample(id, values, true);
    synthRef.current?.lesson(values, notes);
  }, []);
  const playStep = useCallback((active: boolean) => {
    controllerRef.current?.playExample(active);
    synthRef.current?.updateState({ playing: active });
  }, []);
  const endWalk = useCallback(() => setWalk(null), []);
  useLayoutEffect(() => {
    if (!walk) return;
    const escape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        endWalk();
      }
    };
    window.addEventListener('keydown', escape);
    return () => {
      window.removeEventListener('keydown', escape);
      const current = patternIdRef.current;
      const values = allValuesRef.current[current];
      controllerRef.current?.showExample(walk, values, false);
      synthRef.current?.lesson(values, null, playing);
      requestAnimationFrame(() => {
        const origin = walkOrigin.current;
        if (origin?.isConnected) origin.focus({ preventScroll: true });
        else document.querySelector<HTMLButtonElement>('.exhibit-question')?.focus({ preventScroll: true });
      });
    };
  }, [walk, endWalk, playing]);
  useEffect(() => {
    if (webglError || contextLost || patternError) endWalk();
  }, [webglError, contextLost, patternError, endWalk]);
  const startWalk = () => {
    walkOrigin.current = document.activeElement as HTMLElement | null;
    cancelTween();
    stopParamAnimation();
    if (micStatus !== 'off') stopMic();
    setOpenMenu(null);
    setLabOpen(false);
    setModelMenuOpen(false);
    if (patternId === 'fibonacci') {
      setCompactValues(false);
      handleStartStepExplain();
    } else {
      setWalk(patternId);
    }
  };

  const handleExitStepExplain = useCallback(() => {
    controllerRef.current?.setStepExplain(false);
    controllerRef.current?.applyCameraPreset('default');
  }, []);

  const handleStepShowSpirals = useCallback(() => {
    controllerRef.current?.setStepExplain(false);
    setSpiralMode(1);
    controllerRef.current?.setSpiralMode(1);
  }, []);

  // Erklärmodus vorbei (auch durch Modellwechsel): Auto-Orbit zurück
  useEffect(() => {
    if (stepExplain !== null || orbitBeforeStepRef.current === null) return;
    const restore = orbitBeforeStepRef.current;
    orbitBeforeStepRef.current = null;
    setAutoOrbit(restore);
    controllerRef.current?.setAutoOrbit(restore);
  }, [stepExplain]);

  const handleChangeBloomSpeed = useCallback((speed: number) => {
    setBloomSpeed(speed);
    controllerRef.current?.setBloomSpeed(speed);
  }, []);

  return (
    <div
      data-walk={walk ?? undefined}
      data-reading={reading ? (leftColumnOpen ? 'both' : 'right') : undefined}
      data-controls={(labOpen || compactValues) && !reading && !desktop && !presenting && !modelMenuOpen && !measurement.active && !stepExplain && !activeTour && (labOpen || !spiralShown) ? 'compact' : undefined}
      className="relative w-full h-full overflow-hidden bg-[#07090e] select-none"
      style={
        {
          '--stage-shift': `${viewShift}px`,
          '--stage-side': live && desktop ? '328px' : '0px',
          '--dock-h': `${dockHeight}px`,
          '--panel-glow': activePalette.accentHex,
        } as CSSProperties
      }
    >
      {studioOpen && <OptionalPanel label="Lernstudio" onClose={() => setStudioOpen(false)}>
        <Studio initial={patternId} onClose={() => setStudioOpen(false)}
          done={quizSolved} solve={markQuizSolved} discover={markDiscovered}
          onResearch={(id,values) => {
            pendingStudio.current = {id,values};
            handleSelectPattern(id);
            setStudioOpen(false);
          }}/>
      </OptionalPanel>}
      {/* Full-viewport 3D Canvas Container */}
      <div
        ref={mountRef}
        className={`scene-viewport absolute inset-0 w-full h-full ${
          measurement.active
            ? 'cursor-crosshair'
            : 'cursor-grab active:cursor-grabbing'
        }`}
        aria-label={`Interaktive 3D-Ansicht: ${activePattern.title}`}
      />

      {!desktop && !activeTour && !stepExplain && !walk && !presenting && !measurement.active && !modelMenuOpen && (
        <EdgeSwipe
          onPrevious={() => handleSelectPattern(adjacentPattern(patternId, -1))}
          onNext={() => handleSelectPattern(adjacentPattern(patternId, 1))}
        />
      )}

      {walk && (
        <ErrorBoundary fallback={<button className="walk-fallback" onClick={endWalk}>Erklärung nicht verfügbar · Zurück</button>}>
          <Suspense fallback={<button className="walk-fallback" onClick={endWalk}>Lade Erklärung … Abbrechen</button>}>
            <Walkthrough id={walk} analysisLinks={has2DAnalysis ? {tangent:showTangent, integral:showIntegral} : undefined} scene={controllerRef.current} viewport={mountRef.current} sound={soundEnabled} toggleSound={handleToggleSound}
              ambient={sonificationMode === 'ambient'} onPreview={previewStep} onPlay={playStep} onExit={endWalk}
              onKeep={values => { applyExperiment(values, walk === 'plotter2d' ? 'sin(x)' : undefined); endWalk(); }}/>
          </Suspense>
        </ErrorBoundary>
      )}
      {live && (
        <OptionalPanel label="Live-Rechnung" onClose={closeLive}>
          <LiveMath key={patternId} controller={controllerRef} id={patternId} values={shownValues} onClose={closeLive}
            hidden={reading || (!desktop && (openMenu !== null || modelMenuOpen || valuesOpen || labOpen))} />
        </OptionalPanel>
      )}
      {/* Dynamic 3D-Tracked Callout Boxes */}
      {calloutsVisible && (
        <OptionalPanel label="Hinweisansicht" onClose={() => setCalloutsVisible(false)}>
          <TechCallouts
            ref={calloutsRef}
            tangent={has2DAnalysis && showTangent}
            integral={has2DAnalysis && showIntegral}
            anchorValues={activeValues}
            onAnchorsChange={updateAnchors}
            values={{
              ...shownValues,
              _bloom: bloomProgress,
              _piEst: piStats.estimate,
              _piTotal: piStats.total,
              _piInside: piStats.inside,
              _eqX: eqStats.x,
              _eqY: eqStats.y,
              _eqSlope: eqStats.slope,
              _eqTheta: eqStats.theta,
              _eqRadius: eqStats.radius,
            }}
            palette={activePalette}
            visible={calloutsVisible && !live && !walk && !reading && !activeTour && !stepExplain && !webglError && !contextLost}
            sidebarOpen={leftColumnOpen}
            dockHeight={dockHeight}
            hasRightChart={
              showChart &&
              !presenting &&
              (patternId === 'fibonacci' ||
                (patternId === 'piArea' && (activeValues.mode ?? 0) >= 0.5) ||
                patternId === 'primeCount' ||
                patternId === 'sieve' ||
                patternId === 'ulam' ||
                patternId === 'fibSphere' ||
                hasTopicLiveChart(patternId))
            }
            formula={formula}
            modelNote={activePattern.natureNote}
            patternId={patternId}
            onFocusAnchor={handleFocusAnchor}
          />
        </OptionalPanel>
      )}

      {/* Optional 2D Golden Ratio Logarithmic Spiral Overlay */}
      {spiralShown && !webglError && !contextLost && (
        <OptionalPanel label="Spirale" onClose={() => setSpiralGuideVisible(false)}>
          <GoldenSpiralOverlay visible palette={activePalette} dockHeight={dockHeight}
            shiftX={viewShift} settings={spiralSettings} />
        </OptionalPanel>
      )}

      {/* Real-Time Recharts Exponential Growth & Golden Ratio Divergence Graph (Fibonacci only) */}
      {showChart && !reading && patternId === 'fibonacci' && !presenting && !stepExplain && !webglError && !contextLost && (
        <ChartSlot>
          <FibonacciGrowthChart
            bloomProgress={bloomProgress}
            angle={activeValues.angle ?? 137.5}
            count={activeValues.count ?? 520}
            dome={activeValues.dome ?? 0.85}
            palette={activePalette}
          />
        </ChartSlot>
      )}

      {/* Real-Time Recharts Continuous Pi Convergence Graph (piArea Monte-Carlo mode) */}
      {showChart &&
        !reading &&
        patternId === 'piArea' &&
        (activeValues.mode ?? 0) >= 0.5 &&
        !presenting &&
        !webglError &&
        !contextLost && (
        <ChartSlot>
          <PiConvergenceChart
            stats={piStats}
            history={piHistory}
            polygonN={64}
            palette={activePalette}
            onReset={handleResetPi}
          />
        </ChartSlot>
      )}

      {/* Real-Time Recharts Prime Density / Divisor / Gap Analytics (Prime models) */}
      {showChart &&
        !reading &&
        (patternId === 'primeCount' || patternId === 'sieve' || patternId === 'ulam') &&
        // Das Diagramm zählt nur den Nahbereich und widerspräche dem Weitblick
        !(patternId === 'primeCount' && (activeValues.far ?? 0) > 0) &&
        !presenting &&
        !webglError &&
        !contextLost && (
          <ChartSlot>
            <PrimeAnalyticsChart
              patternId={patternId}
              values={activeValues}
              palette={activePalette}
            />
          </ChartSlot>
        )}

      {/* Real-Time Recharts Fibonacci-Sphere Nearest-Neighbor & Latitude Density Chart */}
      {showChart &&
        !reading &&
        patternId === 'fibSphere' &&
        !presenting &&
        !webglError &&
        !contextLost && (
          <ChartSlot>
            <FibSphereChart
              values={activeValues}
              palette={activePalette}
            />
          </ChartSlot>
        )}

      {/* Real-Time Recharts Topic Live Charts (Fourier, Chaos, Quantum, Optics, Kepler, Planck, Wave) */}
      {showChart &&
        !reading &&
        !live &&
        hasTopicLiveChart(patternId) &&
        !presenting &&
        !webglError &&
        !contextLost && (
          <ChartSlot>
            <TopicLiveChart
              patternId={patternId}
              values={activeValues}
              palette={activePalette}
            />
          </ChartSlot>
        )}

      {/* Interactive 3D Pick Detail Inspector */}
      {pickedItem && !reading && !presenting && !webglError && !contextLost && (
        <OptionalPanel label="Punktdetails" onClose={() => controllerRef.current?.clearPick()}>
          <PointInspector
            item={pickedItem}
            palette={activePalette}
            lastPlayedReadout={pickSoundReadout}
            show3DChart={show3DFactorChart}
            chartMode={factorChartMode}
            onToggle3DChart={() => setShow3DFactorChart((prev) => !prev)}
            onChangeChartMode={setFactorChartMode}
            onPlaySound={handlePlayPickedSound}
            onSetProbe={pickedItem.patternId === 'primeCount' ? handleSetProbeFromPick : undefined}
            onClose={() => controllerRef.current?.clearPick()}
          />
        </OptionalPanel>
      )}

      {layerError && (
        <button className="fixed top-20 left-1/2 z-50 -translate-x-1/2 rounded-lg bg-neutral-900 p-3 text-sm text-white"
          onClick={() => setLayerError('')}>{layerError} · Schließen</button>
      )}
      <SceneNotices
        patternId={patternId}
        status={sceneStatus}
        onRetry={() => controllerRef.current?.retryPattern()}
      />

      {filmOpen ? (
        <OptionalPanel label="Film" onClose={closeFilm}>
          {!screen ? <FilmLibrary onStart={selectFilm} onClose={closeFilm}/> :
          sceneReady || webglError ? <FilmPlayer onNext={selectFilm} key={screen} id={screen} controller={controllerRef} onEnd={()=>selectFilm()} onOpenModel={openFilmModel} onFullscreen={toggleFullscreen} />
            : <button className="fixed inset-0 z-50 bg-black text-white" onClick={closeFilm}>3D-Ansicht wird vorbereitet … Abbrechen</button>}
        </OptionalPanel>
      ) : presenting ? (
        <OptionalPanel label="Präsentation" onClose={endPresentation}>
        <Presentation
          pattern={activePattern}
          formula={formula}
          palette={activePalette}
          seconds={presentation.seconds}
          onStep={stepPresentation}
          onEnd={endPresentation}
        />
        </OptionalPanel>
      ) : (
        <>
          {mapOpen && (
            <dialog ref={mapDialog} className="atlas-dialog" aria-label="Wissenskarte"
              onCancel={e => { e.preventDefault(); closeMap(); }}
              onKeyDown={e => e.stopPropagation()}
              onClick={e => { if (e.target === e.currentTarget) closeMap(); }}>
              <ErrorBoundary fallback={<div className="atlas-message" role="alert">
                Die Karte konnte nicht geladen werden. <button onClick={closeMap}>Schließen</button>
              </div>}>
                <Suspense fallback={<div className="atlas-message" role="status">
                  Wissenskarte wird geladen … <button onClick={closeMap}>Schließen</button>
                </div>}>
                  <KnowledgeMap start={patternId} onClose={closeMap}
                    onOpen={id => {
                      closeMap();
                      closeMenu();
                      setModelMenuOpen(false);
                      if (id !== patternId) handleSelectPattern(id);
                    }}
                    onTour={(tour, index) => { closeMap(); handleStartTour(tour, index); }}/>
                </Suspense>
              </ErrorBoundary>
            </dialog>
          )}
          {learnOpen && (
            <dialog ref={learnDialog} className="atlas-dialog learn-dialog" aria-labelledby="learn-entry-title"
              onCancel={e => { e.preventDefault(); closeLearn(); }}
              onKeyDown={e => e.stopPropagation()}
              onClick={e => { if (e.target === e.currentTarget) closeLearn(); }}>
              <ErrorBoundary fallback={<div className="atlas-message" role="alert">
                Der Lerneinstieg konnte nicht geladen werden. <button onClick={closeLearn}>Schließen</button>
              </div>}>
                <Suspense fallback={<div className="atlas-message" role="status">
                  Lerneinstieg wird geladen … <button onClick={closeLearn}>Schließen</button>
                </div>}>
                  <LearningEntry
                    currentPatternId={patternId}
                    explored={explored}
                    discoveries={discoveries}
                    quizSolved={quizSolved}
                    notes={learningNotes}
                    onMarkQuizSolved={markQuizSolved}
                    onSaveNote={saveNote}
                    onResetProgress={resetLearningProgress}
                    onClose={closeLearn}
                    onOpenModel={(id, openLab) => {
                      closeLearn();
                      closeMenu();
                      setModelMenuOpen(false);
                      if (id !== patternId) handleSelectPattern(id);
                      if (openLab) {
                        stopParamAnimation();
                        if (micStatus !== 'off') stopMic();
                        setCompactValues(false);
                        setLabOpen(true);
                      }
                    }}
                    onOpenTour={(tour, index) => {
                      closeLearn();
                      handleStartTour(tour, index);
                    }}
                    onOpenMap={() => {
                      closeLearn();
                      openMap();
                    }}
                  />
                </Suspense>
              </ErrorBoundary>
            </dialog>
          )}
          <AppHeader
            onStudio={() => {
              cancelTween();
              stopParamAnimation();
              if (micStatus !== 'off') stopMic();
              setModelMenuOpen(false);
              setOpenMenu(null);
              setCompactValues(false);
              if (activeTour) setActiveTour(null);
              if (stepExplain) handleExitStepExplain();
              if (labOpen && guided) { closeLab(); return; }
              setGuided(true);
              setLabOpen(true);
            }}
            patternId={patternId}
            activePattern={activePattern}
            activePalette={activePalette}
            section={section}
            hideIntro={Boolean(activeTour || stepExplain || (modelMenuOpen && !desktop))}
            modelMenuOpen={modelMenuOpen}
            openMenu={openMenu}
            onSelectPattern={handleSelectPattern}
            onOpenSection={openSection}
            onOpenFilm={openFilm}
            onReturnToFilm={filmModel === patternId && !activeTour ? () => window.history.back() : undefined}
            onOpenLearn={openLearn}
            onToggleMenu={toggleMenu}
            onCloseMenu={closeMenu}
            onOpenSearch={toggleCommandPalette}
          />

          {supportsCustomFormula(patternId) &&
            !activeTour &&
            !stepExplain &&
            !(modelMenuOpen && !desktop) &&
            !reading &&
            !webglError &&
            !contextLost && (
              <ErrorBoundary fallback={<div role="alert">Formeleingabe nicht verfügbar.</div>}>
              <Suspense fallback={null}>
              <FormulaBar
                patternId={patternId}
                palette={activePalette}
                formulaInput={customFormulas[patternId as CustomFormulaId]}
                formulaError={formulaError}
                onChangeFormula={handleChangeFormula}
                onSelectFormulaPreset={handleSelectFormulaPreset}
                onResetGrowth={handleResetGrowth}
                dockHeight={dockHeight}
              />
              </Suspense>
              </ErrorBoundary>
            )}

          <OptionalPanel key={openMenu} label={reading ? 'Erklärung' : 'Menü'} onClose={closeMenu}>
            {openMenu === 'view' && (
              <ViewMenu
                expandedTools={expandedTools}
                onToggleTools={toggleTools}
                paletteId={paletteId}
                wireframe={wireframe}
                particlesVisible={particlesVisible}
                gridVisible={gridVisible}
                axesVisible={axesVisible}
                calloutsVisible={calloutsVisible}
                autoOrbit={autoOrbit}
                bloomConfig={bloomConfig}
                godRaysEnabled={godRaysEnabled}
                godRayColorShift={godRayColorShift}
                quantumWebEnabled={quantumWebEnabled}
                clippingConfig={clippingConfig}
                measureEnabled={measurement.active}
                onChangeClippingConfig={handleChangeClippingConfig}
                onToggleMeasure={handleToggleMeasure}
                scenery={scenery}
                onSelectPalette={handleSelectPalette}
                onToggleWireframe={handleToggleWireframe}
                onToggleParticles={handleToggleParticles}
                onToggleGrid={handleToggleGrid}
                onToggleAxes={handleToggleAxes}
                onToggleCallouts={handleToggleCallouts}
                liveOn={liveOn}
                onToggleLive={hasLiveMath(patternId) ? toggleLive : undefined}
                onToggleAutoOrbit={handleToggleAutoOrbit}
                onChangeBloomConfig={handleChangeBloomConfig}
                onToggleGodRays={handleToggleGodRays}
                onToggleGodRayColorShift={handleToggleGodRayColorShift}
                onToggleQuantumWeb={handleToggleQuantumWeb}
                onApplyCameraPreset={handleApplyCameraPreset}
                is2D={is2D}
                has2DAnalysis={has2DAnalysis}
                showTangent={showTangent}
                animateTangent={animateTangent}
                tangentSpeed={tangentSpeed}
                showIntegral={showIntegral}
                onToggleTangent={handleToggleTangent}
                onToggleAnimateTangent={handleToggleAnimateTangent}
                onChangeTangentSpeed={handleChangeTangentSpeed}
                onToggleIntegral={handleToggleIntegral}
                onReset2DGrowth={handleResetGrowth}
                onResetCamera={handleResetCamera}
                showChart={showChart}
                onToggleChart={hasChart ? () => setShowChart((prev) => !prev) : undefined}
                onClose={closeMenu}
              />
            )}

            {openMenu === 'look' && (
              <LookMenu
                paletteId={paletteId}
                bloomConfig={bloomConfig}
                godRaysEnabled={godRaysEnabled}
                godRayColorShift={godRayColorShift}
                quantumWebEnabled={quantumWebEnabled}
                scenery={scenery}
                onSelectPalette={handleSelectPalette}
                onChangeBloomConfig={handleChangeBloomConfig}
                onToggleGodRays={handleToggleGodRays}
                onToggleGodRayColorShift={handleToggleGodRayColorShift}
                onToggleQuantumWeb={handleToggleQuantumWeb}
                onClose={closeMenu}
              />
            )}

            {!is2D && openMenu === 'clip' && (
              <ClipMenu
                paletteId={paletteId}
                config={clippingConfig}
                onChange={handleChangeClippingConfig}
                onClose={closeMenu}
              />
            )}

            {!is2D && openMenu === 'camera' && (
              <CameraMenu
                paletteId={paletteId}
                autoOrbit={autoOrbit}
                onToggleAutoOrbit={handleToggleAutoOrbit}
                onSelectPreset={handleApplyCameraPreset}
                onClose={closeMenu}
              />
            )}

            {is2D && has2DAnalysis && openMenu === 'tangent' && (
              <TangentMenu
                paletteId={paletteId}
                showTangent={showTangent}
                animateTangent={animateTangent}
                tangentSpeed={tangentSpeed}
                onToggleTangent={handleToggleTangent}
                onToggleAnimateTangent={handleToggleAnimateTangent}
                onChangeTangentSpeed={handleChangeTangentSpeed}
                onClose={closeMenu}
              />
            )}

            {openMenu === 'show' && (
              <ShowMenu
                palette={activePalette}
                presentation={presentation}
                fullscreen={fullscreen}
                onToggleFullscreen={toggleFullscreen}
                onShare={() => toggleMenu('share')}
                onChangePresentation={setPresentation}
                onStartPresentation={startPresentation}
                onClose={closeMenu}
              />
            )}

            {openMenu === 'share' && (
              <ShareMenu
                link={`${window.location.origin}${window.location.pathname}${hash}`}
                palette={activePalette}
                options={imageOptions}
                onChangeOptions={setImageOptions}
                onSaveImage={handleSaveImage}
                onClose={closeMenu}
              />
            )}

            {openMenu === 'info' && (
              <InfoDrawer
                scene={controllerRef.current} viewport={mountRef.current}
                key={patternId}
                pattern={activePattern}
                curve={has2DAnalysis ? {
                  initial: curveOpen,
                  tangent: showTangent,
                  animateTangent,
                  tangentSpeed,
                  integral: showIntegral,
                  onTangent: handleToggleTangent,
                  onToggleAnimateTangent: handleToggleAnimateTangent,
                  onChangeTangentSpeed: handleChangeTangentSpeed,
                  onIntegral: handleToggleIntegral,
                } : undefined}
                formula={formula}
                values={shownValues}
                onCompare={micStatus === 'off' && !activeTour && !stepExplain ? applyExperiment : undefined}
                onChangeValue={micStatus === 'off' && !activeTour && !stepExplain ? handleUserChangeValue : undefined}
                labOpen={labOpen}
                onExperiment={canExperiment ? (labOpen ? closeMenu : toggleLab) : undefined}
                onWalk={canExperiment ? startWalk : undefined}
                experimentSolved={discoveries.has(patternId)}
                quizSolved={quizSolved}
                onMarkQuizSolved={markQuizSolved}
                note={learningNotes[patternId] ?? ''}
                onSaveNote={(text) => saveNote(patternId, text)}
                onStartTour={handleStartTour}
                onOpenMap={openMap}
                onOpenLearn={openLearn}
                onClose={closeMenu}
                onSelectPattern={(id) => { closeMenu(); handleSelectPattern(id); }}
              />
            )}

          </OptionalPanel>

          {helpOpen && <ShortcutHelp onClose={() => setHelpOpen(false)} />}

          {activeTour && !webglError && !contextLost && (
            <TourOverlay
              tour={activeTour.tour}
              stepIndex={activeTour.stepIndex}
              autoAdvance={activeTour.autoAdvance && !studioOpen && !mapOpen && !learnOpen}
              palette={activePalette}
              shiftX={viewShift}
              onStep={handleStepTour}
              onJumpTo={handleJumpTour}
              onToggleAutoAdvance={handleToggleTourAutoAdvance}
              onExit={handleExitTour}
            />
          )}

          {stepExplain && !webglError && !contextLost && (
            <StepExplainCard
              seed={stepExplain.seed}
              count={stepExplain.count}
              done={stepExplain.done}
              angle={activeValues.angle ?? 137.5}
              playing={playing}
              palette={activePalette}
              shiftX={viewShift}
              bottom={dockHeight + 20}
              onTogglePlaying={handleTogglePlaying}
              onRestart={handleStartStepExplain}
              onShowSpirals={handleStepShowSpirals}
              onExit={handleExitStepExplain}
            />
          )}

          {measurement.active && !webglError && !contextLost && (
            <MeasureOverlay
              measurement={measurement}
              palette={activePalette}
              shiftX={viewShift}
              dockHeight={dockHeight}
              onClear={handleClearMeasurement}
              onClose={handleToggleMeasure}
            />
          )}

          {/* Left column: model list, otherwise the values of the model */}
          {modelMenuOpen && (
            <OptionalPanel label="Modellauswahl" onClose={closeModelMenu}>
              <ModelSidebar
                desktop={desktop}
                key={section === 'tours' ? 'tours' : 'models'}
                tab={section}
                setTab={setSection}
                activePatternId={patternId}
                activeTourId={activeTour?.tour.id ?? null}
                favorites={favorites}
                onToggleFavorite={handleToggleFavorite}
                onClose={closeModelMenu}
                onOpenMap={openMap}
                onShowShortcuts={showShortcuts}
                onSelectPattern={handleSelectPattern}
                onStartTour={handleStartTour}
              />
            </OptionalPanel>
          )}

          {labOpen && (
            <ErrorBoundary fallback={<p role="status" className="fixed top-20 left-4 z-20 text-white">Experiment konnte nicht geladen werden.</p>}>
              <Suspense fallback={null}>
                <ExperimentPanel key={patternId + (guided ? '-studio' : '')} id={patternId} values={activeValues}
                  studio={guided ? {
                    done:quizSolved, solve:markQuizSolved,
                    examples:()=>{setLabOpen(false);setStudioOpen(true);},
                    research:()=>setGuided(false),
                  } : undefined}
                  guide={guideLab} book={seriesBook.current}
                  note={learningNotes[patternId] ?? ''} onNote={text=>saveNote(patternId,text)}
                  onExplain={startWalk} onProgress={() => { setLabOpen(false); openLearn(); }}
                  formula={supportsCustomFormula(patternId) ? customFormulas[patternId as CustomFormulaId] : undefined}
                  seen={discoveries} onComplete={markDiscovered}
                  onApply={applyExperiment} onClose={closeLab}
                  onNext={id => {
                    handleSelectPattern(id);
                    setOpenMenu(null);
                    setLabOpen(true);
                  }} />
              </Suspense>
            </ErrorBoundary>
          )}
          <ValuesPanel
            scene={controllerRef.current} viewport={mountRef.current}
            analysisLinks={has2DAnalysis ? {tangent:showTangent, integral:showIntegral} : undefined}
            exploreFormula={!walk && !stepExplain && !activeTour && !reading && !measurement.active && !webglError && !contextLost && !patternError}
            formula={formula}
            canUndo={valueHistory.canUndo}
            canRedo={valueHistory.canRedo}
            onUndo={undoValues}
            onRedo={redoValues}
            animatedKeys={paramAnimation.animated}
            onToggleAnimate={paramAnimation.toggle}
            activePattern={activePattern}
            values={shownValues}
            lockedKeys={micStatus === 'on' ? micInfo?.keys : undefined}
            micSlot={
              micInfo && (
                <MicControls
                  status={micStatus}
                  error={mic.error}
                  level={mic.live.level}
                  frequency={mic.live.frequency}
                  hint={micInfo.hint}
                  palette={activePalette}
                  onStart={handleStartMic}
                  onStop={stopMic}
                />
              )
            }
            paletteId={paletteId}
            open={valuesOpen}
            hidden={labOpen || (modelMenuOpen && !desktop)}
            soundEnabled={soundEnabled}
            profiles={{ prefs, change, storageError }}
            soundReadout={soundReadout}
            bloomProgress={bloomProgress}
            bloomLoop={bloomLoop}
            bloomSpeed={bloomSpeed}
            bookmarks={bookmarkStore[patternId] ?? []}
            onSaveBookmark={handleSaveBookmark}
            onLoadBookmark={(bm) => {
              stopParamAnimation();
              handleLoadBookmark(bm);
            }}
            onDeleteBookmark={handleDeleteBookmark}
            spiralVisible={spiralGuideVisible}
            spiralSettings={spiralSettings}
            onToggleSpiral={handleToggleSpiral}
            onChangeSpiralSettings={setSpiralSettings}
            onChangeValue={handleUserChangeValue}
            onApplyFourierPreset={handleApplyFourierPreset}
            onResetValues={() => {
              stopParamAnimation();
              handleResetValues();
            }}
            onResetPi={handleResetPi}
            onToggleOpen={toggleValues}
            onChangeBloomProgress={handleChangeBloomProgress}
            onReplayBloom={handleReplayBloom}
            onToggleBloomLoop={handleToggleBloomLoop}
            onChangeBloomSpeed={handleChangeBloomSpeed}
            spiralMode={spiralMode}
            onChangeSpiralMode={handleChangeSpiralMode}
            stepActive={stepExplain !== null}
            canWalk={canWalk}
            onStartStep={startWalk}
            onCurve={has2DAnalysis ? () => { toggleMenu('info'); setCurveOpen(true); } : undefined}
          />

          <ViewBar
            expandedTools={expandedTools}
            palette={activePalette}
            is2D={is2D}
            has2DAnalysis={has2DAnalysis}
            showTangent={showTangent}
            tangentMenuOpen={openMenu === 'tangent'}
            showIntegral={showIntegral}
            onToggleTangentMenu={() => toggleMenu('tangent')}
            onToggleIntegral={handleToggleIntegral}
            playing={playing}
            soundEnabled={soundEnabled}
            hasChart={hasChart}
            showChart={showChart}
            onToggleChart={() => setShowChart((prev) => !prev)}
            wireframe={wireframe}
            axesVisible={axesVisible}
            calloutsVisible={calloutsVisible}
            autoOrbit={autoOrbit}
            fullscreen={fullscreen}
            valuesOpen={valuesOpen}
            labOpen={labOpen}
            onToggleLab={canExperiment ? toggleLab : undefined}
            viewMenuOpen={openMenu === 'view'}
            lookMenuOpen={openMenu === 'look'}
            clipEnabled={clippingConfig.enabled}
            clipMenuOpen={openMenu === 'clip'}
            cameraMenuOpen={openMenu === 'camera'}
            onTogglePlaying={handleTogglePlaying}
            onToggleSound={handleToggleSound}
            onToggleWireframe={handleToggleWireframe}
            onToggleAxes={handleToggleAxes}
            onToggleCallouts={handleToggleCallouts}
            liveOn={liveOn}
            onToggleLive={hasLiveMath(patternId) ? toggleLive : undefined}
            onToggleAutoOrbit={handleToggleAutoOrbit}
            onToggleCameraMenu={() => toggleMenu('camera')}
            onResetCamera={handleResetCamera}
            onReset2DGrowth={handleResetGrowth}
            onToggleFullscreen={toggleFullscreen}
            onToggleValues={toggleValues}
            onToggleViewMenu={() => toggleMenu('view')}
            onToggleLookMenu={() => toggleMenu('look')}
            onToggleClipMenu={() => toggleMenu('clip')}
            onHeightChange={setDockHeight}
          />

          {paletteOpen && (
            <OptionalPanel label="Suche" onClose={() => setPaletteOpen(false)}>
              <CommandPalette
                open={paletteOpen}
                activePatternId={patternId}
                activePalette={activePalette}
                favorites={favorites}
                actions={commandActions}
                onToggleFavorite={handleToggleFavorite}
                onSelectPattern={(id) => handleSelectPattern(id)}
                onSelectPalette={handleSelectPalette}
                onStartTour={handleStartTour}
                onClose={() => setPaletteOpen(false)}
              />
            </OptionalPanel>
          )}

          {dragHud && !webglError && !contextLost && (
            <div
              className="pointer-events-none fixed z-30 flex items-center gap-2 px-2.5 py-1.5 rounded-lg phi-glass-surface text-xs shadow-xl"
              style={{
                left: `${Math.min(Math.max(14, dragHud.screenX + 16), window.innerWidth - 230)}px`,
                top: `${Math.min(Math.max(14, dragHud.screenY - 40), window.innerHeight - 60)}px`,
              }}
            >
              <span
                className="w-1.5 h-1.5 rounded-full shrink-0"
                style={{ backgroundColor: activePalette.accentHex }}
                aria-hidden="true"
              />
              <span className="font-medium text-white whitespace-nowrap">
                {dragHud.label}
              </span>
              {dragHud.readout ? (
                <>
                  <span className="text-neutral-500" aria-hidden="true">
                    ·
                  </span>
                  <span
                    className="font-mono-math tabular-nums whitespace-nowrap"
                    style={{ color: activePalette.accentHex }}
                  >
                    {dragHud.readout}
                  </span>
                </>
              ) : (
                <span className="text-[12px] text-neutral-400 whitespace-nowrap">
                  · Ziehen
                </span>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
