import {
  CSSProperties,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Info,
  Keyboard,
  Share2,
  X,
} from 'lucide-react';
import { AmbientSynth, SonificationMode } from './audio/AmbientSynth';
import { micModel } from './audio/micMapping';
import { FibonacciGrowthChart } from './components/FibonacciGrowthChart';
import { GoldenSpiralOverlay } from './components/GoldenSpiralOverlay';
import { MicControls } from './components/MicControls';
import { ModelSidebar } from './components/ModelSidebar';
import {
  PiConvergenceChart,
  PiHistoryPoint,
} from './components/PiConvergenceChart';
import { Presentation, PresentationSettings } from './components/Presentation';
import {
  ImageOptions,
  SHARE_MENU_TRIGGER_ID,
  ShareMenu,
} from './components/ShareMenu';
import { ShortcutHelp } from './components/ShortcutHelp';
import {
  DEFAULT_SPIRAL_SETTINGS,
  SpiralSettings,
} from './components/SpiralControls';
import { TechCallouts, TechCalloutsHandle } from './components/TechCallouts';
import { ValuesPanel } from './components/ValuesPanel';
import { ViewBar } from './components/ViewBar';
import { ClipMenu, LookMenu, ShowMenu, ViewMenu } from './components/ViewMenu';
import {
  BloomConfig,
  ClippingConfig,
  DEFAULT_BLOOM_CONFIG,
  DEFAULT_CLIPPING_CONFIG,
  MathSceneController,
} from './engine/MathSceneController';
import { PiStats } from './engine/patternBuilders';
import { useMicrophone } from './hooks/useMicrophone';
import { PATTERN_CALLOUTS } from './patterns/callouts';
import {
  adjacentPattern,
  MODEL_CATEGORIES,
  PATTERN_ORDER,
  supportsSpiralGuide,
} from './patterns/categories';
import {
  AllPatternValues,
  createDefaultValues,
  FourierPreset,
  PALETTES,
  PaletteId,
  PATTERN_MAP,
  PatternId,
} from './patterns/types';
import {
  BookmarkStore,
  createBookmarkId,
  loadBookmarks,
  ParamBookmark,
  saveBookmarks,
} from './utils/bookmarks';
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

type MenuId = 'share' | 'info' | 'view' | 'look' | 'show' | 'clip';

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

const headerButtonClass =
  'inline-flex items-center justify-center gap-1.5 h-11 min-w-11 sm:h-8 sm:min-w-8 px-2.5 text-xs font-medium rounded-lg whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white/40';
const headerIdleClass =
  'phi-glass-control text-neutral-300 hover:text-white';
const headerActiveClass = 'phi-glass-control phi-glass-control-active text-white';
const stepButtonClass =
  'inline-flex items-center justify-center w-11 h-11 sm:w-7 sm:h-8 shrink-0 text-neutral-400 hover:text-white cursor-pointer rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-white/40';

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

  const activePattern = PATTERN_MAP[patternId];
  const activeValues = allValues[patternId];
  const activePalette = PALETTES[paletteId];
  const activeCallouts = PATTERN_CALLOUTS[patternId];
  const leftColumnOpen = !presenting && (valuesOpen || modelMenuOpen);
  const spiralShown = spiralGuideVisible && supportsSpiralGuide(patternId);

  const mic = useMicrophone(patternId, allValuesRef, controllerRef);
  const { status: micStatus, start: startMic, stop: stopMic } = mic;
  const micInfo = micModel(patternId);
  // What the model shows right now: sliders plus microphone
  const shownValues =
    micStatus === 'on' ? { ...activeValues, ...mic.live.values } : activeValues;
  const formula = activePattern.formatFormula(shownValues);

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
            onProjectAnchors: (points) => {
              calloutsRef.current?.updateAnchors(points);
            },
            onBloomChange: (progress) => {
              setBloomProgress(progress);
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
          }
        );
        ctrl.setCalloutAnchors(
          PATTERN_CALLOUTS[initialPattern].map((c) => c.anchor(values))
        );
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
      const goalVals: Record<string, number> = {
        ...startVals,
        ...targetVals,
      };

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
    (id: PatternId, updateUrl = true) => {
      cancelTween();
      if (updateUrl && id !== patternIdRef.current) {
        const entry = (target: PatternId) =>
          buildHash({
            patternId: target,
            values: allValuesRef.current[target],
            paletteId: paletteIdRef.current,
          });
        // Store the latest slider values in the entry we are leaving
        window.history.replaceState(null, '', entry(patternIdRef.current));
        window.history.pushState(null, '', entry(id));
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
        controllerRef.current?.updateValues(nextPatternVals);
        synthRef.current?.updateState({ values: nextPatternVals });
        return { ...prev, [patternId]: nextPatternVals };
      });
    },
    [cancelTween, patternId]
  );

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
      handleSelectPattern(view.patternId, false);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [handleSelectPalette, handleSelectPattern]);

  const hash = buildHash({ patternId, values: activeValues, paletteId });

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

  const handleToggleCallouts = useCallback(() => {
    setCalloutsVisible((prev) => !prev);
  }, []);

  const handleToggleSpiral = useCallback(() => {
    setSpiralGuideVisible((prev) => !prev);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      // Leave browser shortcuts such as Ctrl+P or Ctrl+R alone
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      // The shortcut dialog handles its own keys
      if (helpOpen) return;
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) {
        return;
      }
      if (e.code === 'Space') {
        // Keyboard users activate the focused button with Space
        if (target?.closest('button')?.matches(':focus-visible')) return;
        e.preventDefault();
        handleTogglePlaying();
      } else if (e.key === 'Escape') {
        setOpenMenu(null);
        setModelMenuOpen(false);
        if (presenting) endPresentation();
      } else if (presenting && e.key === 'ArrowRight') {
        stepPresentation(1);
      } else if (presenting && e.key === 'ArrowLeft') {
        stepPresentation(-1);
      } else if (presenting && ['?', 'l', 'h'].includes(e.key.toLowerCase())) {
        // These open menus that are hidden right now
        return;
      } else if (e.key === '?') {
        showShortcuts();
      } else {
        const actions: Record<string, () => void> = {
          l: toggleModelMenu,
          h: toggleValues,
          c: handleToggleCallouts,
          g: () => {
            if (supportsSpiralGuide(patternId)) handleToggleSpiral();
          },
          w: handleToggleWireframe,
          s: handleToggleClipping,
          b: handleToggleGlow,
          p: handleToggleParticles,
          o: handleToggleAutoOrbit,
          r: handleResetCamera,
          m: handleToggleSound,
          f: toggleFullscreen,
          v: presenting ? endPresentation : startPresentation,
        };
        actions[e.key.toLowerCase()]?.();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    helpOpen,
    patternId,
    presenting,
    endPresentation,
    startPresentation,
    stepPresentation,
    toggleFullscreen,
    handleResetCamera,
    handleToggleAutoOrbit,
    handleToggleCallouts,
    handleToggleClipping,
    handleToggleGlow,
    handleToggleParticles,
    handleTogglePlaying,
    handleToggleSound,
    handleToggleSpiral,
    handleToggleWireframe,
    showShortcuts,
    toggleModelMenu,
    toggleValues,
  ]);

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
        className="absolute inset-0 w-full h-full cursor-grab active:cursor-grabbing"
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
        <FibonacciGrowthChart
          bloomProgress={bloomProgress}
          angle={activeValues.angle ?? 137.5}
          count={activeValues.count ?? 520}
          dome={activeValues.dome ?? 0.85}
          palette={activePalette}
        />
      )}

      {/* Real-Time Recharts Continuous Pi Convergence Graph (Pi only) */}
      {patternId === 'pi' && !presenting && !webglError && !contextLost && (
        <PiConvergenceChart
          stats={piStats}
          history={piHistory}
          polygonN={Math.max(3, Math.round(activeValues.polygon ?? 10))}
          palette={activePalette}
          onReset={handleResetPi}
        />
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
                ? 'Der Grafik-Kontext wurde unterbrochen. Bitte warte einen Moment oder lade die Seite neu.'
                : 'Dein Browser unterstützt die benötigte WebGL-Darstellung nicht.'}
            </p>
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
          {/* Top bar: which model (left), share and explanation (right) */}
          <header className="phi-spring-header pointer-events-none fixed top-3 left-3 right-3 sm:top-5 sm:left-5 sm:right-5 z-20 flex items-start justify-between gap-3">
            <div className="min-w-0 max-w-2xl">
              <div className="flex items-center gap-3 min-w-0">
                <h1 className="sr-only sm:not-sr-only font-display text-lg font-medium tracking-tight text-white whitespace-nowrap shrink-0">
                  PhiRaum
                </h1>
                <span className="hidden sm:inline text-neutral-600" aria-hidden="true">
                  /
                </span>
                <nav
                  aria-label="Modell wechseln"
                  className={`pointer-events-auto flex items-center min-w-0 rounded-lg phi-glass-control ${
                    modelMenuOpen ? 'phi-glass-control-active' : ''
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => handleSelectPattern(adjacentPattern(patternId, -1))}
                    aria-label="Vorheriges Modell"
                    title="Vorheriges Modell"
                    className={stepButtonClass}
                  >
                    <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                  </button>
                  <button
                    id="phi-model-switcher"
                    type="button"
                    onClick={toggleModelMenu}
                    aria-expanded={modelMenuOpen}
                    aria-controls="phi-model-drawer"
                    title="Modellauswahl (L)"
                    className="inline-flex items-center gap-1.5 min-w-0 h-11 sm:h-8 px-1 text-sm font-medium text-white cursor-pointer rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-white/40"
                  >
                    <span className="truncate">{activePattern.shortLabel}</span>
                    <ChevronDown
                      className="w-3.5 h-3.5 shrink-0"
                      style={{ color: activePalette.accentHex }}
                      aria-hidden="true"
                    />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSelectPattern(adjacentPattern(patternId, 1))}
                    aria-label="Nächstes Modell"
                    title="Nächstes Modell"
                    className={stepButtonClass}
                  >
                    <ChevronRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                </nav>
                <p className="hidden lg:block text-sm text-neutral-400 truncate">
                  {activePattern.title}
                </p>
              </div>
              <p
                className="font-mono-math mt-1 text-[11px] sm:text-xs truncate"
                style={{ color: activePalette.accentHex }}
              >
                {formula}
              </p>
            </div>

            <div className="pointer-events-auto flex items-center gap-1 shrink-0">
              <button
                id={SHARE_MENU_TRIGGER_ID}
                type="button"
                onClick={() => toggleMenu('share')}
                aria-expanded={openMenu === 'share'}
                aria-controls="phi-share-menu"
                aria-label="Teilen"
                title="Link kopieren oder Bild speichern"
                className={`${headerButtonClass} ${openMenu === 'share' ? headerActiveClass : headerIdleClass}`}
              >
                <Share2 className="w-4 h-4" aria-hidden="true" />
                <span className="hidden sm:inline">Teilen</span>
              </button>
              <button
                type="button"
                onClick={() => toggleMenu('info')}
                aria-expanded={openMenu === 'info'}
                aria-label="Über dieses Muster"
                title="Über dieses Muster"
                className={`${headerButtonClass} ${openMenu === 'info' ? headerActiveClass : headerIdleClass}`}
              >
                <Info className="w-4 h-4" aria-hidden="true" />
                <span className="hidden sm:inline">Info</span>
              </button>
            </div>
          </header>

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
              onChangeClippingConfig={handleChangeClippingConfig}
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

          {openMenu === 'clip' && (
            <ClipMenu
              paletteId={paletteId}
              config={clippingConfig}
              onChange={handleChangeClippingConfig}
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

          {/* Optional Compact Context Drawer (Closed by Default for Minimal Viewport) */}
          {openMenu === 'info' && (
            <aside
              aria-label="Erläuterung zum Muster"
              className="fixed top-[68px] right-3 sm:top-16 sm:right-5 z-30 w-[calc(100vw-24px)] max-w-xs rounded-2xl phi-glass-surface phi-spring-menu-header p-4 text-left"
            >
              <div className="flex items-start justify-between gap-3">
                <h2 className="font-display text-sm font-medium text-white">
                  {activePattern.title}
                </h2>
                <button
                  type="button"
                  onClick={closeMenu}
                  aria-label="Schließen"
                  className="p-0.5 text-neutral-400 hover:text-white transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-neutral-300">
                {activePattern.natureNote}
              </p>
              <div className="mt-3 pt-2.5 border-t border-white/[0.08]">
                <p className="text-[11px] text-neutral-400">
                  {activePattern.natureExamples}
                </p>
              </div>
              <button
                type="button"
                onClick={showShortcuts}
                className="mt-2.5 inline-flex items-center gap-1.5 min-h-8 text-[11px] text-neutral-400 hover:text-white cursor-pointer rounded-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-white/40"
              >
                <Keyboard className="w-3.5 h-3.5" aria-hidden="true" />
                Tastenkürzel (?)
              </button>
            </aside>
          )}

          {/* Left column: model list, otherwise the values of the model */}
          <ModelSidebar
            open={modelMenuOpen}
            activePatternId={patternId}
            palette={activePalette}
            onClose={() => setModelMenuOpen(false)}
            onShowShortcuts={showShortcuts}
            onSelectPattern={handleSelectPattern}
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
            onTogglePlaying={handleTogglePlaying}
            onToggleSound={handleToggleSound}
            onToggleGlow={handleToggleGlow}
            onToggleWireframe={handleToggleWireframe}
            onToggleParticles={handleToggleParticles}
            onToggleGrid={handleToggleGrid}
            onToggleCallouts={handleToggleCallouts}
            onToggleAutoOrbit={handleToggleAutoOrbit}
            onResetCamera={handleResetCamera}
            onToggleFullscreen={toggleFullscreen}
            onToggleValues={toggleValues}
            onToggleViewMenu={() => toggleMenu('view')}
            onToggleLookMenu={() => toggleMenu('look')}
            onToggleShowMenu={() => toggleMenu('show')}
            onToggleClipMenu={() => toggleMenu('clip')}
            onHeightChange={setDockHeight}
          />
        </>
      )}
    </div>
  );
}
