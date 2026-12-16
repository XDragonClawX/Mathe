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
  Eye,
  Info,
  Keyboard,
  X,
} from 'lucide-react';
import { AmbientSynth } from './audio/AmbientSynth';
import { ControlDock } from './components/ControlDock';
import { FibonacciGrowthChart } from './components/FibonacciGrowthChart';
import { GoldenSpiralOverlay } from './components/GoldenSpiralOverlay';
import { ModelSidebar } from './components/ModelSidebar';
import {
  PiConvergenceChart,
  PiHistoryPoint,
} from './components/PiConvergenceChart';
import { ShortcutHelp } from './components/ShortcutHelp';
import {
  DEFAULT_SPIRAL_SETTINGS,
  SpiralSettings,
} from './components/SpiralControls';
import { TechCallouts, TechCalloutsHandle } from './components/TechCallouts';
import { VIEW_MENU_TRIGGER_ID, ViewMenu } from './components/ViewMenu';
import {
  BloomConfig,
  DEFAULT_BLOOM_CONFIG,
  MathSceneController,
} from './engine/MathSceneController';
import { PiStats } from './engine/patternBuilders';
import { PATTERN_CALLOUTS } from './patterns/callouts';
import { adjacentPattern, supportsSpiralGuide } from './patterns/categories';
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

const DEFAULT_PATTERN: PatternId = 'fibonacci';

/** Model named in the URL (#/lorenz), if it exists. */
function readHashPattern(): PatternId | null {
  const id = window.location.hash.replace(/^#\/?/, '');
  return Object.prototype.hasOwnProperty.call(PATTERN_MAP, id)
    ? (id as PatternId)
    : null;
}

const headerButtonClass =
  'inline-flex items-center justify-center gap-1.5 h-11 min-w-11 sm:h-8 sm:min-w-8 px-2.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white/40';
const headerIdleClass =
  'bg-[#0c0f16]/85 border-white/10 text-neutral-300 hover:text-white hover:border-white/20';
const headerActiveClass = 'bg-[#171b25] border-white/25 text-white';
const stepButtonClass =
  'inline-flex items-center justify-center w-11 h-11 sm:w-7 sm:h-8 shrink-0 text-neutral-400 hover:text-white cursor-pointer rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-white/40';

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const controllerRef = useRef<MathSceneController | null>(null);
  const synthRef = useRef<AmbientSynth | null>(null);
  const calloutsRef = useRef<TechCalloutsHandle | null>(null);
  const tweenFrameRef = useRef<number | null>(null);

  const [initialPattern] = useState<PatternId>(
    () => readHashPattern() ?? DEFAULT_PATTERN
  );
  const [patternId, setPatternId] = useState<PatternId>(initialPattern);
  const patternIdRef = useRef<PatternId>(patternId);
  patternIdRef.current = patternId;
  // Phones start with the sliders folded away so the model stays visible
  const [startMinimized] = useState(
    () => window.matchMedia('(max-width: 639px)').matches
  );
  const [dockHeight, setDockHeight] = useState(46);
  const [spiralSettings, setSpiralSettings] = useState<SpiralSettings>(
    DEFAULT_SPIRAL_SETTINGS
  );
  const [helpOpen, setHelpOpen] = useState(false);
  const [allValues, setAllValues] = useState<AllPatternValues>(() =>
    createDefaultValues()
  );
  const allValuesRef = useRef<AllPatternValues>(allValues);
  allValuesRef.current = allValues;
  const [paletteId, setPaletteId] = useState<PaletteId>('amber');
  const [playing, setPlaying] = useState<boolean>(true);
  const [gridVisible, setGridVisible] = useState<boolean>(true);
  const [particlesVisible, setParticlesVisible] = useState<boolean>(true);
  const [calloutsVisible, setCalloutsVisible] = useState<boolean>(true);
  const [spiralGuideVisible, setSpiralGuideVisible] = useState<boolean>(false);
  const [wireframe, setWireframe] = useState<boolean>(false);
  const [autoOrbit, setAutoOrbit] = useState<boolean>(true);
  const [modelMenuOpen, setModelMenuOpen] = useState<boolean>(false);
  const [minimizedByPattern, setMinimizedByPattern] = useState<
    Partial<Record<PatternId, boolean>>
  >({});
  const [bloomConfig, setBloomConfig] = useState<BloomConfig>({
    ...DEFAULT_BLOOM_CONFIG,
  });
  const [viewMenuOpen, setViewMenuOpen] = useState<boolean>(false);
  const [bookmarkStore, setBookmarkStore] = useState<BookmarkStore>(() =>
    loadBookmarks()
  );
  const [infoOpen, setInfoOpen] = useState<boolean>(false);
  const [contextLost, setContextLost] = useState<boolean>(false);
  const [webglError, setWebglError] = useState<boolean>(false);

  const [soundEnabled, setSoundEnabled] = useState<boolean>(false);
  const [soundVolume, setSoundVolume] = useState<number>(0.55);
  const [soundReadout, setSoundReadout] = useState<string>('');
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
  const activeSlidersMinimized =
    minimizedByPattern[patternId] ?? startMinimized;
  const spiralShown = spiralGuideVisible && supportsSpiralGuide(patternId);

  // Mount Three.js controller & lazy Web Audio synthesizer once
  useEffect(() => {
    const defaults = createDefaultValues();
    const synth = new AmbientSynth(
      {
        patternId: initialPattern,
        values: defaults[initialPattern],
        paletteId: 'amber',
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
          defaults[initialPattern],
          'amber',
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
          PATTERN_CALLOUTS[initialPattern].map((c) =>
            c.anchor(defaults[initialPattern])
          )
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
  }, [initialPattern]);

  // Keep 3D callout anchor world coordinates synced with pattern & parameter changes
  useEffect(() => {
    controllerRef.current?.setCalloutAnchors(
      activeCallouts.map((c) => c.anchor(activeValues))
    );
  }, [activeCallouts, activeValues]);

  const handleToggleSound = useCallback(() => {
    const target = !soundEnabled;
    setSoundEnabled(target);
    synthRef.current?.setEnabled(target).then((active) => {
      if (!active && target) setSoundEnabled(false);
    });
  }, [soundEnabled]);

  const handleChangeVolume = useCallback((volume: number) => {
    setSoundVolume(volume);
    synthRef.current?.setVolume(volume);
  }, []);

  const toggleSlidersMinimized = useCallback(() => {
    setMinimizedByPattern((prev) => ({
      ...prev,
      [patternId]: !(prev[patternId] ?? startMinimized),
    }));
  }, [patternId, startMinimized]);

  // Below lg the drawer and the right-hand panels would cover each other
  const toggleModelMenu = useCallback(() => {
    setModelMenuOpen((prev) => !prev);
    if (window.innerWidth < 1024) {
      setViewMenuOpen(false);
      setInfoOpen(false);
    }
  }, []);

  const toggleViewMenu = useCallback(() => {
    setViewMenuOpen((prev) => !prev);
    setInfoOpen(false);
    if (window.innerWidth < 1024) setModelMenuOpen(false);
  }, []);

  const toggleInfo = useCallback(() => {
    setInfoOpen((prev) => !prev);
    setViewMenuOpen(false);
    if (window.innerWidth < 1024) setModelMenuOpen(false);
  }, []);

  const showShortcuts = useCallback(() => {
    setViewMenuOpen(false);
    setInfoOpen(false);
    setHelpOpen(true);
  }, []);

  const closeViewMenu = useCallback(() => setViewMenuOpen(false), []);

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
        window.history.pushState(null, '', `#/${id}`);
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

  // Browser back/forward and hand-edited URLs
  useEffect(() => {
    const onPopState = () => {
      const id = readHashPattern() ?? DEFAULT_PATTERN;
      if (id !== patternIdRef.current) handleSelectPattern(id, false);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [handleSelectPattern]);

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

  const handleChangeBloomConfig = useCallback((next: BloomConfig) => {
    setBloomConfig(next);
    controllerRef.current?.setBloomConfig(next);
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
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
        return;
      }
      if (e.code === 'Space') {
        // Keyboard users activate the focused button with Space
        if (target?.closest('button')?.matches(':focus-visible')) return;
        e.preventDefault();
        handleTogglePlaying();
      } else if (e.key === 'Escape') {
        setInfoOpen(false);
        setModelMenuOpen(false);
      } else if (e.key === '?') {
        showShortcuts();
      } else {
        const actions: Record<string, () => void> = {
          l: toggleModelMenu,
          h: toggleSlidersMinimized,
          c: handleToggleCallouts,
          g: () => {
            if (supportsSpiralGuide(patternId)) handleToggleSpiral();
          },
          w: handleToggleWireframe,
          b: () =>
            handleChangeBloomConfig({
              ...bloomConfig,
              enabled: !bloomConfig.enabled,
            }),
          p: handleToggleParticles,
          o: handleToggleAutoOrbit,
          r: handleResetCamera,
          m: handleToggleSound,
        };
        actions[e.key.toLowerCase()]?.();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    bloomConfig,
    helpOpen,
    patternId,
    handleChangeBloomConfig,
    handleResetCamera,
    handleToggleAutoOrbit,
    handleToggleCallouts,
    handleToggleParticles,
    handleTogglePlaying,
    handleToggleSound,
    handleToggleSpiral,
    handleToggleWireframe,
    showShortcuts,
    toggleModelMenu,
    toggleSlidersMinimized,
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
      style={{ '--dock-h': `${dockHeight}px` } as CSSProperties}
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
          ...activeValues,
          _bloom: bloomProgress,
          _piEst: piStats.estimate,
          _piTotal: piStats.total,
          _piInside: piStats.inside,
        }}
        palette={activePalette}
        visible={calloutsVisible && !webglError && !contextLost}
        sidebarOpen={modelMenuOpen}
        dockHeight={dockHeight}
        hasRightChart={patternId === 'fibonacci' || patternId === 'pi'}
        formula={activePattern.formatFormula(activeValues)}
        modelNote={activePattern.natureNote}
        patternId={patternId}
      />

      {/* Optional 2D Golden Ratio Logarithmic Spiral Overlay */}
      <GoldenSpiralOverlay
        visible={spiralShown && !webglError && !contextLost}
        palette={activePalette}
        dockHeight={dockHeight}
        settings={spiralSettings}
      />

      {/* Real-Time Recharts Exponential Growth & Golden Ratio Divergence Graph (Fibonacci only) */}
      {patternId === 'fibonacci' && !webglError && !contextLost && (
        <FibonacciGrowthChart
          bloomProgress={bloomProgress}
          angle={activeValues.angle ?? 137.5}
          count={activeValues.count ?? 520}
          dome={activeValues.dome ?? 0.85}
          palette={activePalette}
        />
      )}

      {/* Real-Time Recharts Continuous Pi Convergence Graph (Pi only) */}
      {patternId === 'pi' && !webglError && !contextLost && (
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

      {/* Top bar: which model (left), how it looks (right) */}
      <header className="pointer-events-none fixed top-3 left-3 right-3 sm:top-5 sm:left-5 sm:right-5 z-20 flex items-start justify-between gap-3">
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
              className="pointer-events-auto flex items-center min-w-0 rounded-lg bg-[#0c0f16]/90 border border-white/12"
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
            {activePattern.formatFormula(activeValues)}
          </p>
        </div>

        <div className="pointer-events-auto flex items-center gap-1 shrink-0">
          <button
            id={VIEW_MENU_TRIGGER_ID}
            type="button"
            onClick={toggleViewMenu}
            aria-expanded={viewMenuOpen}
            aria-controls="phi-view-menu"
            aria-label="Ansicht"
            title="Darstellung, Effekte und Kamera"
            className={`${headerButtonClass} ${viewMenuOpen ? headerActiveClass : headerIdleClass}`}
          >
            <Eye className="w-4 h-4" aria-hidden="true" />
            <span className="hidden sm:inline">Ansicht</span>
          </button>
          <button
            type="button"
            onClick={toggleInfo}
            aria-expanded={infoOpen}
            aria-label="Über dieses Muster"
            title="Über dieses Muster"
            className={`${headerButtonClass} ${infoOpen ? headerActiveClass : headerIdleClass}`}
          >
            <Info className="w-4 h-4" aria-hidden="true" />
            <span className="hidden sm:inline">Info</span>
          </button>
        </div>
      </header>

      {viewMenuOpen && (
        <ViewMenu
          paletteId={paletteId}
          wireframe={wireframe}
          particlesVisible={particlesVisible}
          gridVisible={gridVisible}
          calloutsVisible={calloutsVisible}
          autoOrbit={autoOrbit}
          bloomConfig={bloomConfig}
          onSelectPalette={handleSelectPalette}
          onToggleWireframe={handleToggleWireframe}
          onToggleParticles={handleToggleParticles}
          onToggleGrid={handleToggleGrid}
          onToggleCallouts={handleToggleCallouts}
          onToggleAutoOrbit={handleToggleAutoOrbit}
          onChangeBloomConfig={handleChangeBloomConfig}
          onResetCamera={handleResetCamera}
          onClose={closeViewMenu}
        />
      )}

      {helpOpen && <ShortcutHelp onClose={() => setHelpOpen(false)} />}

      {/* Optional Compact Context Drawer (Closed by Default for Minimal Viewport) */}
      {infoOpen && (
        <aside
          aria-label="Erläuterung zum Muster"
          className="fixed top-[68px] right-3 sm:top-16 sm:right-5 z-30 w-[calc(100vw-24px)] max-w-xs rounded-2xl bg-[#0c0f16]/96 border border-white/12 p-4 text-left"
        >
          <div className="flex items-start justify-between gap-3">
            <h2 className="font-display text-sm font-medium text-white">
              {activePattern.title}
            </h2>
            <button
              type="button"
              onClick={() => setInfoOpen(false)}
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

      {/* Collapsible Left Model Selector Drawer */}
      <ModelSidebar
        open={modelMenuOpen}
        activePatternId={patternId}
        palette={activePalette}
        onClose={() => setModelMenuOpen(false)}
        onShowShortcuts={showShortcuts}
        onSelectPattern={handleSelectPattern}
      />

      {/* Streamlined Bottom Per-Model Value Controls Dock */}
      <ControlDock
        activePattern={activePattern}
        values={activeValues}
        paletteId={paletteId}
        playing={playing}
        slidersMinimized={activeSlidersMinimized}
        sidebarOpen={modelMenuOpen}
        soundEnabled={soundEnabled}
        soundVolume={soundVolume}
        soundReadout={soundReadout}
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
        onHeightChange={setDockHeight}
        onChangeValue={handleChangeValue}
        onApplyFourierPreset={handleApplyFourierPreset}
        onResetValues={handleResetValues}
        onResetPi={handleResetPi}
        onTogglePlaying={handleTogglePlaying}
        onToggleSlidersMinimized={toggleSlidersMinimized}
        onToggleSound={handleToggleSound}
        onChangeVolume={handleChangeVolume}
        onChangeBloomProgress={handleChangeBloomProgress}
        onReplayBloom={handleReplayBloom}
        onToggleBloomLoop={handleToggleBloomLoop}
        onChangeBloomSpeed={handleChangeBloomSpeed}
      />
    </div>
  );
}
