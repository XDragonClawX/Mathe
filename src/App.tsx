import {
  CSSProperties,
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { AmbientSynth, SonificationMode } from './audio/AmbientSynth';
import { micModel } from './audio/micMapping';
import { AppHeader, HeaderMenuId } from './components/AppHeader';
import { CommandAction, CommandPalette } from './components/CommandPalette';
import { GoldenSpiralOverlay } from './components/GoldenSpiralOverlay';
import { InfoDrawer } from './components/InfoDrawer';
import { MeasureOverlay } from './components/MeasureOverlay';
import { MicControls } from './components/MicControls';
import { ModelSidebar } from './components/ModelSidebar';
import type { PiHistoryPoint } from './components/PiConvergenceChart';
import { Presentation, PresentationSettings } from './components/Presentation';
import { ImageOptions, ShareMenu } from './components/ShareMenu';
import { ShortcutHelp } from './components/ShortcutHelp';
import {
  DEFAULT_SPIRAL_SETTINGS,
  SpiralSettings,
} from './components/SpiralControls';
import { TechCallouts, TechCalloutsHandle } from './components/TechCallouts';
import { TourOverlay } from './components/TourOverlay';
import { ValuesPanel } from './components/ValuesPanel';
import { ViewBar } from './components/ViewBar';
import {
  CameraMenu,
  ClipMenu,
  LookMenu,
  ShowMenu,
  ViewMenu,
} from './components/ViewMenu';
import {
  BloomConfig,
  CameraPreset,
  ClippingConfig,
  DEFAULT_BLOOM_CONFIG,
  DEFAULT_CLIPPING_CONFIG,
  DragHudState,
  MathSceneController,
  MeasurementResult,
} from './engine/MathSceneController';
import { PiStats } from './engine/patternBuilders';
import { useAppShortcuts } from './hooks/useAppShortcuts';
import { useMicrophone } from './hooks/useMicrophone';
import { PATTERN_CALLOUTS } from './patterns/callouts';
import {
  is2DPattern,
  MODEL_CATEGORIES,
  PATTERN_ORDER,
  supportsCustomFormula,
  supportsSpiralGuide,
} from './patterns/categories';
import { GuidedTour } from './patterns/tours';
import {
  Equation2DStats,
  getStoredCustomFormula,
  liveEquation2DStats,
  setStoredCustomFormula,
} from './utils/equation2dStore';
import {
  formatExponentialFormula,
  formatLinearFormula,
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
  DEFAULT_PALETTE,
  parseHash,
  SharedView,
} from './utils/shareLink';

const DEFAULT_PATTERN: PatternId = 'fibonacci';

/** Tailwind's sm breakpoint: below it menus are sheets, above it columns */
const PHONE_MAX = 640;
/** From this width on the values sit in a left column */
const COLUMN_MIN = 480;

type MenuId = HeaderMenuId;

/** Model, slider values and color from the URL, or the start model. */
function readSharedView(): SharedView {
  return (
    parseHash(window.location.hash) ?? {
      patternId: DEFAULT_PATTERN,
      values: createDefaultValues()[DEFAULT_PATTERN],
      paletteId: DEFAULT_PALETTE,
    }
  );
}

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const controllerRef = useRef<MathSceneController | null>(null);
  const synthRef = useRef<AmbientSynth | null>(null);
  const calloutsRef = useRef<TechCalloutsHandle | null>(null);
  const tweenFrameRef = useRef<number | null>(null);

  const [initialView] = useState(readSharedView);
  const [patternId, setPatternId] = useState<PatternId>(initialView.patternId);
  const patternIdRef = useRef<PatternId>(patternId);
  patternIdRef.current = patternId;
  // Phones start with the values folded away so the model stays visible
  const [valuesOpen, setValuesOpen] = useState(
    () => window.innerWidth >= COLUMN_MIN
  );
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
  const paletteIdRef = useRef<PaletteId>(paletteId);
  paletteIdRef.current = paletteId;
  const [playing, setPlaying] = useState<boolean>(true);
  const [gridVisible, setGridVisible] = useState<boolean>(true);
  const [particlesVisible, setParticlesVisible] = useState<boolean>(true);
  const [calloutsVisible, setCalloutsVisible] = useState<boolean>(true);
  const [spiralGuideVisible, setSpiralGuideVisible] = useState<boolean>(false);
  const [wireframe, setWireframe] = useState<boolean>(false);
  const [autoOrbit, setAutoOrbit] = useState<boolean>(true);
  const [modelMenuOpen, setModelMenuOpen] = useState<boolean>(false);
  const [bloomConfig, setBloomConfig] = useState<BloomConfig>({
    ...DEFAULT_BLOOM_CONFIG,
  });
  const [godRaysEnabled, setGodRaysEnabled] = useState<boolean>(true);
  const [godRayColorShift, setGodRayColorShift] = useState<boolean>(true);
  const [quantumWebEnabled, setQuantumWebEnabled] = useState<boolean>(true);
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
  const [activeTour, setActiveTour] = useState<{
    tour: GuidedTour;
    stepIndex: number;
    autoAdvance: boolean;
  } | null>(null);
  const [openMenu, setOpenMenu] = useState<MenuId | null>(null);
  const [imageOptions, setImageOptions] = useState<ImageOptions>({
    longSide: 3840,
    transparent: false,
    labels: false,
  });
  const [fullscreen, setFullscreen] = useState<boolean>(false);
  const [presenting, setPresenting] = useState<boolean>(false);
  const [presentation, setPresentation] = useState<PresentationSettings>({
    group: '',
    seconds: 20,
  });
  // Whether the presentation opened fullscreen itself and has to close it
  const ownFullscreenRef = useRef(false);
  const [bookmarkStore, setBookmarkStore] = useState<BookmarkStore>(() =>
    loadBookmarks()
  );
  const [contextLost, setContextLost] = useState<boolean>(false);
  const [webglError, setWebglError] = useState<boolean>(false);
  // Nach 5 s ohne Wiederherstellung den Knopf „Neu laden“ zeigen
  const [contextLostLong, setContextLostLong] = useState(false);
  useEffect(() => {
    if (!contextLost) {
      setContextLostLong(false);
      return;
    }
    const t = window.setTimeout(() => setContextLostLong(true), 5000);
    return () => window.clearTimeout(t);
  }, [contextLost]);
  const [patternError, setPatternError] = useState<{
    id: PatternId;
    kind: 'load' | 'runtime';
  } | null>(null);

  const [soundEnabled, setSoundEnabled] = useState<boolean>(false);
  const [soundVolume, setSoundVolume] = useState<number>(0.55);
  const [soundReadout, setSoundReadout] = useState<string>('');
  const [sonificationMode, setSonificationMode] =
    useState<SonificationMode>('ambient');
  const [bloomProgress, setBloomProgress] = useState<number>(0);
  const [bloomLoop, setBloomLoop] = useState<boolean>(false);
  const [bloomSpeed, setBloomSpeed] = useState<number>(1.0);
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
  const [customFormulas, setCustomFormulas] = useState<{
    linear2d: string;
    exponential2d: string;
  }>(() => {
    const base = {
      linear2d: getStoredCustomFormula('linear2d').expr,
      exponential2d: getStoredCustomFormula('exponential2d').expr,
    };
    if (
      initialView.formula &&
      (initialView.patternId === 'linear2d' ||
        initialView.patternId === 'exponential2d')
    ) {
      const parsed = parseMathFormula(initialView.formula);
      if (parsed.ok) {
        setStoredCustomFormula(
          initialView.patternId,
          initialView.formula,
          parsed.fn
        );
        base[initialView.patternId] = initialView.formula;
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
  const activeCallouts = PATTERN_CALLOUTS[patternId];
  const is2D = is2DPattern(patternId);
  const leftColumnOpen = !presenting && (valuesOpen || modelMenuOpen);
  const spiralShown = spiralGuideVisible && supportsSpiralGuide(patternId);

  const mic = useMicrophone(patternId, allValuesRef, controllerRef);
  const { status: micStatus, start: startMic, stop: stopMic } = mic;
  const micInfo = micModel(patternId);
  // What the model shows right now: sliders plus microphone
  const shownValues =
    micStatus === 'on' ? { ...activeValues, ...mic.live.values } : activeValues;
  const formula = supportsCustomFormula(patternId)
    ? `f(x) = ${customFormulas[patternId as 'linear2d' | 'exponential2d']}`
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
      (text) => setSoundReadout(text)
    );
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
                synthRef.current?.updateState({ values: merged });
              }
              if (update.customFormula !== undefined && supportsCustomFormula(pid)) {
                const targetId = pid as 'linear2d' | 'exponential2d';
                setCustomFormulas((prev) => ({
                  ...prev,
                  [targetId]: update.customFormula!,
                }));
                setFormulaError(null);
              }
            },
          }
        );
        ctrl.setCalloutAnchors(
          PATTERN_CALLOUTS[initialPattern].map((c) => c.anchor(values))
        );
        setBloomConfig(ctrl.getBloomConfig());
        controllerRef.current = ctrl;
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

  // Keep 3D callout anchor world coordinates synced with pattern & parameter changes
  useEffect(() => {
    controllerRef.current?.setCalloutAnchors(
      activeCallouts.map((c) => c.anchor(activeValues))
    );
  }, [activeCallouts, activeValues]);

  // Center the model in the space next to the left column
  useEffect(() => {
    const update = () => {
      const width = window.innerWidth;
      const shift =
        leftColumnOpen && width >= COLUMN_MIN
          ? Math.round(Math.min(146, width * 0.114))
          : 0;
      setViewShift(shift);
      controllerRef.current?.setViewShift(shift);
    };
    update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, [leftColumnOpen]);

  const handleToggleSound = useCallback(() => {
    const target = !soundEnabled;
    // The microphone would hear the app itself
    if (target) stopMic();
    setSoundEnabled(target);
    synthRef.current?.setEnabled(target).then((active) => {
      if (!active && target) setSoundEnabled(false);
    });
  }, [soundEnabled, stopMic]);

  const handleStartMic = useCallback(() => {
    if (soundEnabled) handleToggleSound();
    startMic();
  }, [soundEnabled, handleToggleSound, startMic]);

  const handleChangeVolume = useCallback((volume: number) => {
    setSoundVolume(volume);
    synthRef.current?.setVolume(volume);
  }, []);

  const handleChangeSonificationMode = useCallback((mode: SonificationMode) => {
    setSonificationMode(mode);
    synthRef.current?.setSonificationMode(mode);
  }, []);

  const closeMenu = useCallback(() => setOpenMenu(null), []);

  const toggleValues = useCallback(() => {
    // The model list covers the values, so bring them back first
    setValuesOpen((prev) => modelMenuOpen || !prev);
    setModelMenuOpen(false);
  }, [modelMenuOpen]);

  const toggleModelMenu = useCallback(() => {
    setModelMenuOpen((prev) => !prev);
    setOpenMenu(null);
  }, []);

  const toggleMenu = useCallback((id: MenuId) => {
    setOpenMenu((prev) => (prev === id ? null : id));
    if (window.innerWidth < PHONE_MAX) setModelMenuOpen(false);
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
    (id: PatternId, updateUrl = true, clearTour = true) => {
      cancelTween();
      if (clearTour) setActiveTour(null);
      if (updateUrl && id !== patternIdRef.current) {
        const entry = (target: PatternId) =>
          buildHash({
            patternId: target,
            values: allValuesRef.current[target],
            paletteId: paletteIdRef.current,
            formula: supportsCustomFormula(target)
              ? customFormulasRef.current[target as 'linear2d' | 'exponential2d']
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
      setPatternId(id);
      const currentVals = allValuesRef.current[id];
      if (id === 'pi') {
        setPiHistory([]);
        setPiStats({
          estimate: 0,
          total: 0,
          inside: 0,
          polygonN: Math.max(3, Math.round(currentVals?.polygon ?? 10)),
        });
      }
      controllerRef.current?.setPattern(id, currentVals);
      synthRef.current?.updateState({ patternId: id, values: currentVals });
    },
    [cancelTween]
  );

  const handleChangeValue = useCallback(
    (key: string, value: number) => {
      cancelTween();
      setAllValues((prev) => {
        const nextPatternVals = { ...prev[patternId], [key]: value };
        allValuesRef.current = { ...prev, [patternId]: nextPatternVals };

        // Sync standard parameter sliders back to the editable 2D header formula
        if (patternId === 'linear2d' && (key === 'slope' || key === 'intercept')) {
          const expr = formatLinearFormula(
            nextPatternVals.slope ?? 0.75,
            nextPatternVals.intercept ?? 1.0
          );
          const parsed = parseMathFormula(expr);
          if (parsed.ok) {
            setStoredCustomFormula('linear2d', expr, parsed.fn);
            setCustomFormulas((f) => ({ ...f, linear2d: expr }));
            setFormulaError(null);
          }
        } else if (
          patternId === 'exponential2d' &&
          (key === 'initial' || key === 'rate')
        ) {
          const expr = formatExponentialFormula(
            nextPatternVals.initial ?? 0.6,
            nextPatternVals.rate ?? 0.32
          );
          const parsed = parseMathFormula(expr);
          if (parsed.ok) {
            setStoredCustomFormula('exponential2d', expr, parsed.fn);
            setCustomFormulas((f) => ({ ...f, exponential2d: expr }));
            setFormulaError(null);
          }
        }

        controllerRef.current?.updateValues(nextPatternVals);
        synthRef.current?.updateState({ values: nextPatternVals });
        return { ...prev, [patternId]: nextPatternVals };
      });
    },
    [cancelTween, patternId]
  );

  const handleChangeFormula = useCallback(
    (expr: string) => {
      if (!supportsCustomFormula(patternId)) return;
      const targetId = patternId as 'linear2d' | 'exponential2d';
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
      const targetId = patternId as 'linear2d' | 'exponential2d';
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
      const nextFourier = { ...allValuesRef.current.fourier };
      preset.harmonics.forEach((amp, idx) => {
        nextFourier[`h${idx + 1}`] = amp;
      });
      tweenPatternValues('fourier', nextFourier, 540);
    },
    [tweenPatternValues]
  );

  const handleResetValues = useCallback(() => {
    const defaults = createDefaultValues()[patternId];
    if (patternId === 'pi') {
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
    }
    tweenPatternValues(patternId, defaults, 480);
  }, [patternId, tweenPatternValues]);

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

  const handleSelectPalette = useCallback((id: PaletteId) => {
    setPaletteId(id);
    controllerRef.current?.setPalette(id);
    synthRef.current?.updateState({ paletteId: id });
  }, []);

  // Browser back/forward and hand-edited URLs
  useEffect(() => {
    const onPopState = () => {
      const view = readSharedView();
      handleSelectPalette(view.paletteId);
      allValuesRef.current = {
        ...allValuesRef.current,
        [view.patternId]: view.values,
      };
      setAllValues(allValuesRef.current);
      if (
        view.formula &&
        (view.patternId === 'linear2d' || view.patternId === 'exponential2d')
      ) {
        const parsed = parseMathFormula(view.formula);
        if (parsed.ok) {
          setStoredCustomFormula(view.patternId, view.formula, parsed.fn);
          setCustomFormulas((prev) => ({
            ...prev,
            [view.patternId]: view.formula!,
          }));
        }
      }
      handleSelectPattern(view.patternId, false);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [handleSelectPalette, handleSelectPattern]);

  const hash = buildHash({
    patternId,
    values: activeValues,
    paletteId,
    formula: supportsCustomFormula(patternId)
      ? customFormulas[patternId as 'linear2d' | 'exponential2d']
      : undefined,
  });

  // Keep the address bar current without filling the browser history
  useEffect(() => {
    if (!window.location.hash && hash === `#/${DEFAULT_PATTERN}`) return;
    const timer = window.setTimeout(() => {
      if (window.location.hash !== hash) {
        window.history.replaceState(null, '', hash);
      }
    }, 300);
    return () => window.clearTimeout(timer);
  }, [hash]);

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

  const toggleFullscreen = useCallback(() => {
    ownFullscreenRef.current = false;
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    else document.documentElement.requestFullscreen?.().catch(() => {});
  }, []);

  const endPresentation = useCallback(() => {
    setPresenting(false);
    if (ownFullscreenRef.current && document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    }
    ownFullscreenRef.current = false;
  }, []);

  const stepPresentation = useCallback(
    (step: 1 | -1) => {
      const ids =
        MODEL_CATEGORIES.find((c) => c.label === presentation.group)?.ids ??
        PATTERN_ORDER;
      const index = ids.indexOf(patternIdRef.current);
      const next = index < 0 ? 0 : (index + step + ids.length) % ids.length;
      // No history entries, otherwise Back would replay the whole show
      handleSelectPattern(ids[next], false);
    },
    [presentation.group, handleSelectPattern]
  );

  const startPresentation = useCallback(() => {
    setModelMenuOpen(false);
    setOpenMenu(null);
    setPresenting(true);
    const group = MODEL_CATEGORIES.find((c) => c.label === presentation.group);
    if (group && !group.ids.includes(patternIdRef.current)) stepPresentation(1);
    // iPhones have no fullscreen for web pages, the show runs anyway
    if (!document.fullscreenElement && document.fullscreenEnabled) {
      ownFullscreenRef.current = true;
      document.documentElement.requestFullscreen().catch(() => {
        ownFullscreenRef.current = false;
      });
    }
  }, [presentation.group, stepPresentation]);

  useEffect(() => {
    const onFullscreenChange = () => {
      const active = document.fullscreenElement !== null;
      setFullscreen(active);
      // Esc leaves fullscreen without a key event
      if (!active && ownFullscreenRef.current) {
        ownFullscreenRef.current = false;
        setPresenting(false);
      }
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () =>
      document.removeEventListener('fullscreenchange', onFullscreenChange);
  }, []);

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

  const handleToggleParticles = useCallback(() => {
    setParticlesVisible((prev) => {
      const next = !prev;
      controllerRef.current?.setParticlesVisible(next);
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

  const handleToggleQuantumWeb = useCallback(() => {
    setQuantumWebEnabled((prev) => {
      const next = !prev;
      controllerRef.current?.setQuantumWebEnabled(next);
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
    setMeasurement((prev) => {
      const nextActive = !prev.active;
      controllerRef.current?.setMeasureEnabled(nextActive);
      return { ...prev, active: nextActive };
    });
  }, []);

  const handleClearMeasurement = useCallback(() => {
    controllerRef.current?.clearMeasurement();
  }, []);

  const applyTourStop = useCallback(
    (tour: GuidedTour, idx: number) => {
      const stop = tour.stops[idx];
      if (!stop) return;
      if (stop.paletteId) {
        handleSelectPalette(stop.paletteId);
      }
      if (stop.values) {
        const merged = sanitizePatternValues(stop.patternId, {
          ...allValuesRef.current[stop.patternId],
          ...stop.values,
        });
        allValuesRef.current = {
          ...allValuesRef.current,
          [stop.patternId]: merged,
        };
        setAllValues(allValuesRef.current);
      }
      handleSelectPattern(stop.patternId, false, false);
      if (stop.cameraPreset && stop.cameraPreset !== 'default') {
        const preset = stop.cameraPreset;
        requestAnimationFrame(() => {
          controllerRef.current?.applyCameraPreset(preset);
        });
      }
    },
    [handleSelectPalette, handleSelectPattern]
  );

  const handleStartTour = useCallback(
    (tour: GuidedTour) => {
      setOpenMenu(null);
      setActiveTour({ tour, stepIndex: 0, autoAdvance: false });
      applyTourStop(tour, 0);
    },
    [applyTourStop]
  );

  const activeTourRef = useRef(activeTour);
  activeTourRef.current = activeTour;

  const handleStepTour = useCallback(
    (delta: -1 | 1) => {
      const cur = activeTourRef.current;
      if (!cur) return;
      const len = cur.tour.stops.length;
      const nextIdx = (cur.stepIndex + delta + len) % len;
      setActiveTour({ ...cur, stepIndex: nextIdx });
      applyTourStop(cur.tour, nextIdx);
    },
    [applyTourStop]
  );

  const handleJumpTour = useCallback(
    (idx: number) => {
      const cur = activeTourRef.current;
      if (!cur) return;
      const clamped = Math.max(0, Math.min(cur.tour.stops.length - 1, idx));
      setActiveTour({ ...cur, stepIndex: clamped });
      applyTourStop(cur.tour, clamped);
    },
    [applyTourStop]
  );

  const handleToggleTourAutoAdvance = useCallback(() => {
    setActiveTour((prev) =>
      prev ? { ...prev, autoAdvance: !prev.autoAdvance } : null
    );
  }, []);

  const handleExitTour = useCallback(() => {
    setActiveTour(null);
  }, []);

  const handleToggleCallouts = useCallback(() => {
    setCalloutsVisible((prev) => !prev);
  }, []);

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
    setPaletteOpen((prev) => !prev);
  }, []);

  const closeAllMenus = useCallback(() => {
    setOpenMenu(null);
    setModelMenuOpen(false);
    setPaletteOpen(false);
  }, []);

  const commandActions = useMemo<CommandAction[]>(() => {
    const list: CommandAction[] = [
      {
        id: 'toggle-play',
        label: playing ? 'Animation pausieren' : 'Animation starten',
        detail: 'Zeitentwicklung der Szene umschalten',
        shortcut: 'Leertaste',
        keywords: 'play pause start stopp animation',
        run: handleTogglePlaying,
      },
      {
        id: 'toggle-sound',
        label: soundEnabled ? 'Klang ausschalten' : 'Klang einschalten',
        detail: 'Mathematische Sonifikation der Parameter',
        shortcut: 'M',
        keywords: 'ton musik audio sound stumm',
        run: handleToggleSound,
      },
      {
        id: 'reset-camera',
        label: is2D ? '2D-Ansicht zentrieren' : 'Kamera zentrieren',
        detail: 'Auf die Standardperspektive zurücksetzen',
        shortcut: 'R',
        keywords: 'kamera reset zentrieren fokus ansicht',
        run: handleResetCamera,
      },
    ];
    if (is2D) {
      list.push({
        id: 'reset-2d-growth',
        label: 'Wachstum & Winkel zurücksetzen (t = 0)',
        detail: '2D-Fortschritt und Kamera-Zoom neu starten',
        keywords: 'reset 2d wachstum t=0 neu starten',
        run: handleResetGrowth,
      });
    } else {
      list.push(
        {
          id: 'toggle-wireframe',
          label: wireframe ? 'Drahtgitter ausschalten' : 'Drahtgitter einschalten',
          detail: 'Geometrie-Netz sichtbar machen',
          shortcut: 'W',
          keywords: 'wireframe gitter netz 3d',
          run: handleToggleWireframe,
        },
        {
          id: 'toggle-clipping',
          label: clippingConfig.enabled
            ? 'Schnitt-Ebene ausblenden'
            : 'Schnitt-Ebene einblenden',
          detail: '3D-Querschnitt durch das Modell',
          shortcut: 'S',
          keywords: 'querschnitt schnitt clipping',
          run: handleToggleClipping,
        },
        {
          id: 'toggle-orbit',
          label: autoOrbit ? 'Auto-Orbit anhalten' : 'Auto-Orbit starten',
          detail: 'Automatische Kameradrehung umschalten',
          shortcut: 'O',
          keywords: 'drehen orbit rotation kamera',
          run: handleToggleAutoOrbit,
        }
      );
    }
    list.push(
      {
        id: 'toggle-measure',
        label: measurement.active ? 'Messwerkzeug beenden' : 'Abstände messen',
        detail: 'Zwei Punkte auf dem Modell anklicken',
        shortcut: 'D',
        keywords: 'messen abstand winkel distanz lineal',
        run: handleToggleMeasure,
      },
      {
        id: 'toggle-glow',
        label: bloomConfig.enabled ? 'Glow ausschalten' : 'Glow einschalten',
        detail: 'Lichtschein und Bloom-Effekt umschalten',
        shortcut: 'B',
        keywords: 'glow bloom licht leuchten',
        run: handleToggleGlow,
      },
      {
        id: 'toggle-callouts',
        label: calloutsVisible ? 'Callouts ausblenden' : 'Callouts einblenden',
        detail: 'Formel-Beschriftungen im Sichtfeld',
        shortcut: 'C',
        keywords: 'callouts beschriftung labels hinweise',
        run: handleToggleCallouts,
      },
      {
        id: 'toggle-values',
        label: valuesOpen ? 'Werte-Leiste einklappen' : 'Werte-Leiste öffnen',
        detail: 'Parameter und Regler links anzeigen',
        shortcut: 'H',
        keywords: 'werte regler parameter schieberegler',
        run: toggleValues,
      },
      {
        id: 'toggle-models',
        label: 'Modellauswahl & Touren öffnen',
        detail: 'Alle Kategorien und Themen-Touren',
        shortcut: 'L',
        keywords: 'modelle kategorien touren katalog',
        run: toggleModelMenu,
      },
      {
        id: 'show-shortcuts',
        label: 'Tastenkürzel anzeigen',
        detail: 'Alle verfügbaren Kürzel im Überblick',
        shortcut: '?',
        keywords: 'hilfe tasten shortcuts',
        run: showShortcuts,
      }
    );
    return list;
  }, [
    autoOrbit,
    bloomConfig.enabled,
    calloutsVisible,
    clippingConfig.enabled,
    handleResetCamera,
    handleResetGrowth,
    handleToggleAutoOrbit,
    handleToggleCallouts,
    handleToggleClipping,
    handleToggleGlow,
    handleToggleMeasure,
    handleTogglePlaying,
    handleToggleSound,
    handleToggleWireframe,
    is2D,
    measurement.active,
    playing,
    showShortcuts,
    soundEnabled,
    toggleModelMenu,
    toggleValues,
    valuesOpen,
    wireframe,
  ]);

  useAppShortcuts({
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
    handleToggleWireframe,
    showShortcuts,
    toggleCommandPalette,
    toggleModelMenu,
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

  const handleChangeBloomSpeed = useCallback((speed: number) => {
    setBloomSpeed(speed);
    controllerRef.current?.setBloomSpeed(speed);
  }, []);

  return (
    <div
      className="relative w-full h-full overflow-hidden bg-[#07090e] select-none"
      style={
        {
          '--dock-h': `${dockHeight}px`,
          '--panel-glow': activePalette.accentHex,
        } as CSSProperties
      }
    >
      {/* Full-viewport 3D Canvas Container */}
      <div
        ref={mountRef}
        className={`absolute inset-0 w-full h-full ${
          measurement.active
            ? 'cursor-crosshair'
            : 'cursor-grab active:cursor-grabbing'
        }`}
        aria-label={`Interaktive 3D-Ansicht: ${activePattern.title}`}
      />

      {/* Dynamic 3D-Tracked Callout Boxes */}
      <TechCallouts
        ref={calloutsRef}
        specs={activeCallouts}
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
        visible={calloutsVisible && !webglError && !contextLost}
        sidebarOpen={leftColumnOpen}
        dockHeight={dockHeight}
        hasRightChart={
          !presenting && (patternId === 'fibonacci' || patternId === 'pi')
        }
        formula={formula}
        modelNote={activePattern.natureNote}
        patternId={patternId}
        onFocusAnchor={handleFocusAnchor}
      />

      {/* Optional 2D Golden Ratio Logarithmic Spiral Overlay */}
      <GoldenSpiralOverlay
        visible={spiralShown && !webglError && !contextLost}
        palette={activePalette}
        dockHeight={dockHeight}
        shiftX={viewShift}
        settings={spiralSettings}
      />

      {/* Real-Time Recharts Exponential Growth & Golden Ratio Divergence Graph (Fibonacci only) */}
      {patternId === 'fibonacci' && !presenting && !webglError && !contextLost && (
        <Suspense fallback={null}>
          <FibonacciGrowthChart
            bloomProgress={bloomProgress}
            angle={activeValues.angle ?? 137.5}
            count={activeValues.count ?? 520}
            dome={activeValues.dome ?? 0.85}
            palette={activePalette}
          />
        </Suspense>
      )}

      {/* Real-Time Recharts Continuous Pi Convergence Graph (Pi only) */}
      {patternId === 'pi' && !presenting && !webglError && !contextLost && (
        <Suspense fallback={null}>
          <PiConvergenceChart
            stats={piStats}
            history={piHistory}
            polygonN={Math.max(3, Math.round(activeValues.polygon ?? 10))}
            palette={activePalette}
            onReset={handleResetPi}
          />
        </Suspense>
      )}

      {/* Hinweis, wenn ein einzelnes Modell nicht lädt oder abstürzt */}
      {patternError && patternError.id === patternId && !webglError && !contextLost && (
        <div
          role="alert"
          className="absolute left-1/2 top-20 z-30 w-[min(92vw,26rem)] -translate-x-1/2 rounded-xl border border-white/10 bg-[#0d1119]/95 p-4 text-sm text-neutral-300 shadow-xl backdrop-blur"
        >
          <p className="font-medium text-white">
            {patternError.kind === 'load'
              ? `„${PATTERN_MAP[patternError.id]?.shortLabel ?? patternError.id}“ konnte nicht geladen werden.`
              : `„${PATTERN_MAP[patternError.id]?.shortLabel ?? patternError.id}“ ist auf einen Fehler gestoßen.`}
          </p>
          <p className="mt-1 text-xs text-neutral-400">
            {patternError.kind === 'load'
              ? 'Prüfe die Internetverbindung und versuche es erneut.'
              : 'Die übrige App läuft weiter. Du kannst es erneut versuchen oder ein anderes Modell wählen.'}
          </p>
          <div className="mt-3 flex gap-2">
            <button
              type="button"
              onClick={() => {
                setPatternError(null);
                controllerRef.current?.retryPattern();
              }}
              className="rounded-lg bg-white/15 px-3 py-1.5 text-xs font-medium text-white hover:bg-white/25"
            >
              Erneut versuchen
            </button>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="rounded-lg px-3 py-1.5 text-xs text-neutral-300 hover:bg-white/10"
            >
              Seite neu laden
            </button>
            <button
              type="button"
              onClick={() => setPatternError(null)}
              aria-label="Hinweis schließen"
              className="ml-auto rounded-lg px-2 py-1.5 text-xs text-neutral-400 hover:bg-white/10"
            >
              Schließen
            </button>
          </div>
        </div>
      )}

      {/* WebGL Fallback / Context Lost Notice */}
      {(webglError || contextLost) && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#07090e]/95 px-6 text-center">
          <div className="max-w-md space-y-2">
            <h2 className="font-display text-xl font-medium text-white">
              3D-Ansicht derzeit nicht verfügbar
            </h2>
            <p className="text-sm text-neutral-400">
              {contextLost
                ? contextLostLong
                  ? 'Die Grafikkarte hat die 3D-Ansicht nicht zurückgegeben. Lade die Seite neu, um weiterzumachen.'
                  : 'Der Grafik-Kontext wurde unterbrochen. Einen Moment, die Ansicht wird wiederhergestellt …'
                : 'Dein Browser unterstützt die benötigte WebGL-Darstellung nicht.'}
            </p>
            {contextLostLong && (
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="mt-2 rounded-lg border border-white/15 bg-white/10 px-4 py-2 text-sm font-medium text-white hover:bg-white/20"
              >
                Seite neu laden
              </button>
            )}
          </div>
        </div>
      )}

      {presenting ? (
        <Presentation
          pattern={activePattern}
          formula={formula}
          palette={activePalette}
          seconds={presentation.seconds}
          onStep={stepPresentation}
          onEnd={endPresentation}
        />
      ) : (
        <>
          <AppHeader
            patternId={patternId}
            activePattern={activePattern}
            activePalette={activePalette}
            formula={formula}
            formulaInput={
              supportsCustomFormula(patternId)
                ? customFormulas[patternId as 'linear2d' | 'exponential2d']
                : undefined
            }
            formulaError={
              supportsCustomFormula(patternId) ? formulaError : null
            }
            onChangeFormula={handleChangeFormula}
            onSelectFormulaPreset={handleSelectFormulaPreset}
            onResetGrowth={handleResetGrowth}
            modelMenuOpen={modelMenuOpen}
            openMenu={openMenu}
            onSelectPattern={handleSelectPattern}
            onToggleModelMenu={toggleModelMenu}
            onToggleMenu={toggleMenu}
            onOpenSearch={() => setPaletteOpen(true)}
          />

          {openMenu === 'view' && (
            <ViewMenu
              paletteId={paletteId}
              wireframe={wireframe}
              particlesVisible={particlesVisible}
              gridVisible={gridVisible}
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
              onSelectPalette={handleSelectPalette}
              onToggleWireframe={handleToggleWireframe}
              onToggleParticles={handleToggleParticles}
              onToggleGrid={handleToggleGrid}
              onToggleCallouts={handleToggleCallouts}
              onToggleAutoOrbit={handleToggleAutoOrbit}
              onChangeBloomConfig={handleChangeBloomConfig}
              onToggleGodRays={handleToggleGodRays}
              onToggleGodRayColorShift={handleToggleGodRayColorShift}
              onToggleQuantumWeb={handleToggleQuantumWeb}
              onApplyCameraPreset={handleApplyCameraPreset}
              is2D={is2D}
              onReset2DGrowth={handleResetGrowth}
              onResetCamera={handleResetCamera}
              fullscreen={fullscreen}
              presentation={presentation}
              onToggleFullscreen={toggleFullscreen}
              onChangePresentation={setPresentation}
              onStartPresentation={startPresentation}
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

          {openMenu === 'show' && (
            <ShowMenu
              presentation={presentation}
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

          {helpOpen && <ShortcutHelp onClose={() => setHelpOpen(false)} />}

          {openMenu === 'info' && (
            <InfoDrawer
              pattern={activePattern}
              formula={formula}
              palette={activePalette}
              onShowShortcuts={showShortcuts}
              onClose={closeMenu}
            />
          )}

          {activeTour && !webglError && !contextLost && (
            <TourOverlay
              tour={activeTour.tour}
              stepIndex={activeTour.stepIndex}
              autoAdvance={activeTour.autoAdvance}
              palette={activePalette}
              shiftX={viewShift}
              onStep={handleStepTour}
              onJumpTo={handleJumpTour}
              onToggleAutoAdvance={handleToggleTourAutoAdvance}
              onExit={handleExitTour}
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
          <ModelSidebar
            open={modelMenuOpen}
            activePatternId={patternId}
            activeTourId={activeTour?.tour.id ?? null}
            palette={activePalette}
            favorites={favorites}
            onToggleFavorite={handleToggleFavorite}
            onClose={() => setModelMenuOpen(false)}
            onShowShortcuts={showShortcuts}
            onSelectPattern={handleSelectPattern}
            onStartTour={handleStartTour}
          />

          <ValuesPanel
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
            hidden={modelMenuOpen}
            soundEnabled={soundEnabled}
            soundVolume={soundVolume}
            soundReadout={soundReadout}
            sonificationMode={sonificationMode}
            bloomProgress={bloomProgress}
            bloomLoop={bloomLoop}
            bloomSpeed={bloomSpeed}
            bookmarks={bookmarkStore[patternId] ?? []}
            onSaveBookmark={handleSaveBookmark}
            onLoadBookmark={handleLoadBookmark}
            onDeleteBookmark={handleDeleteBookmark}
            spiralVisible={spiralGuideVisible}
            spiralSettings={spiralSettings}
            onToggleSpiral={handleToggleSpiral}
            onChangeSpiralSettings={setSpiralSettings}
            onChangeValue={handleChangeValue}
            onApplyFourierPreset={handleApplyFourierPreset}
            onResetValues={handleResetValues}
            onResetPi={handleResetPi}
            onToggleOpen={toggleValues}
            onChangeVolume={handleChangeVolume}
            onChangeSonificationMode={handleChangeSonificationMode}
            onChangeBloomProgress={handleChangeBloomProgress}
            onReplayBloom={handleReplayBloom}
            onToggleBloomLoop={handleToggleBloomLoop}
            onChangeBloomSpeed={handleChangeBloomSpeed}
          />

          <ViewBar
            palette={activePalette}
            is2D={is2D}
            playing={playing}
            soundEnabled={soundEnabled}
            glow={bloomConfig.enabled}
            wireframe={wireframe}
            particlesVisible={particlesVisible}
            gridVisible={gridVisible}
            calloutsVisible={calloutsVisible}
            autoOrbit={autoOrbit}
            fullscreen={fullscreen}
            valuesOpen={valuesOpen}
            viewMenuOpen={openMenu === 'view'}
            lookMenuOpen={openMenu === 'look'}
            showMenuOpen={openMenu === 'show'}
            clipEnabled={clippingConfig.enabled}
            clipMenuOpen={openMenu === 'clip'}
            measureEnabled={measurement.active}
            cameraMenuOpen={openMenu === 'camera'}
            onTogglePlaying={handleTogglePlaying}
            onToggleSound={handleToggleSound}
            onToggleGlow={handleToggleGlow}
            onToggleWireframe={handleToggleWireframe}
            onToggleParticles={handleToggleParticles}
            onToggleGrid={handleToggleGrid}
            onToggleCallouts={handleToggleCallouts}
            onToggleAutoOrbit={handleToggleAutoOrbit}
            onToggleMeasure={handleToggleMeasure}
            onToggleCameraMenu={() => toggleMenu('camera')}
            onResetCamera={handleResetCamera}
            onReset2DGrowth={handleResetGrowth}
            onToggleFullscreen={toggleFullscreen}
            onToggleValues={toggleValues}
            onToggleViewMenu={() => toggleMenu('view')}
            onToggleLookMenu={() => toggleMenu('look')}
            onToggleShowMenu={() => toggleMenu('show')}
            onToggleClipMenu={() => toggleMenu('clip')}
            onHeightChange={setDockHeight}
          />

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
                <span className="text-[11px] text-neutral-400 whitespace-nowrap">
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
