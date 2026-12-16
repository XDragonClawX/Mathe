import { useCallback, useEffect, useRef, useState } from 'react';
import { Box, Compass, Crosshair, Grid3x3, Info, Orbit, RotateCw, Sun, X } from 'lucide-react';
import { AmbientSynth } from './audio/AmbientSynth';
import { BloomPanel } from './components/BloomPanel';
import { ControlDock } from './components/ControlDock';
import { FibonacciGrowthChart } from './components/FibonacciGrowthChart';
import { GoldenSpiralOverlay } from './components/GoldenSpiralOverlay';
import { ModelSidebar } from './components/ModelSidebar';
import {
  PiConvergenceChart,
  PiHistoryPoint,
} from './components/PiConvergenceChart';
import { TechCallouts, TechCalloutsHandle } from './components/TechCallouts';
import {
  BloomConfig,
  DEFAULT_BLOOM_CONFIG,
  MathSceneController,
} from './engine/MathSceneController';
import { PiStats } from './engine/patternBuilders';
import { PATTERN_CALLOUTS } from './patterns/callouts';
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

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const controllerRef = useRef<MathSceneController | null>(null);
  const synthRef = useRef<AmbientSynth | null>(null);
  const calloutsRef = useRef<TechCalloutsHandle | null>(null);
  const tweenFrameRef = useRef<number | null>(null);

  const [patternId, setPatternId] = useState<PatternId>('fibonacci');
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
  const [bloomPanelOpen, setBloomPanelOpen] = useState<boolean>(false);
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
  const activeSlidersMinimized = Boolean(minimizedByPattern[patternId]);

  // Mount Three.js controller & lazy Web Audio synthesizer once
  useEffect(() => {
    const defaults = createDefaultValues();
    const synth = new AmbientSynth(
      {
        patternId: 'fibonacci',
        values: defaults.fibonacci,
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
          'fibonacci',
          defaults.fibonacci,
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
          PATTERN_CALLOUTS.fibonacci.map((c) => c.anchor(defaults.fibonacci))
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
  }, []);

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

  // Keyboard shortcuts: Space = Play/Pause, L = Models drawer, H = Values minimize, R = Reset Camera, M = Sound toggle
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
        return;
      }
      if (e.code === 'Space') {
        e.preventDefault();
        setPlaying((prev) => {
          const next = !prev;
          controllerRef.current?.setPlaying(next);
          synthRef.current?.updateState({ playing: next });
          return next;
        });
      } else if (e.key === 'l' || e.key === 'L') {
        setModelMenuOpen((prev) => !prev);
      } else if (e.key === 'h' || e.key === 'H') {
        setMinimizedByPattern((prev) => ({
          ...prev,
          [patternId]: !prev[patternId],
        }));
      } else if (e.key === 'c' || e.key === 'C') {
        setCalloutsVisible((prev) => !prev);
      } else if (e.key === 'g' || e.key === 'G') {
        setSpiralGuideVisible((prev) => !prev);
      } else if (e.key === 'w' || e.key === 'W') {
        setWireframe((prev) => {
          const next = !prev;
          controllerRef.current?.setWireframe(next);
          return next;
        });
      } else if (e.key === 'b' || e.key === 'B') {
        setBloomConfig((prev) => {
          const next = { ...prev, enabled: !prev.enabled };
          controllerRef.current?.setBloomConfig(next);
          return next;
        });
      } else if (e.key === 'p' || e.key === 'P') {
        setParticlesVisible((prev) => {
          const next = !prev;
          controllerRef.current?.setParticlesVisible(next);
          return next;
        });
      } else if (e.key === 'o' || e.key === 'O') {
        setAutoOrbit((prev) => {
          const next = !prev;
          controllerRef.current?.setAutoOrbit(next);
          return next;
        });
      } else if (e.key === 'r' || e.key === 'R') {
        controllerRef.current?.resetCamera();
      } else if (e.key === 'm' || e.key === 'M') {
        handleToggleSound();
      } else if (e.key === 'Escape') {
        setInfoOpen(false);
        setModelMenuOpen(false);
        setBloomPanelOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleToggleSound, patternId]);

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
    (id: PatternId) => {
      cancelTween();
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
    <div className="relative w-full h-full overflow-hidden bg-[#07090e] select-none">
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
        dockCollapsed={activeSlidersMinimized}
        hasRightChart={patternId === 'fibonacci' || patternId === 'pi'}
        formula={activePattern.formatFormula(activeValues)}
        modelNote={activePattern.natureNote}
        patternId={patternId}
      />

      {/* Optional 2D Golden Ratio Logarithmic Spiral Overlay */}
      <GoldenSpiralOverlay
        visible={spiralGuideVisible && !webglError && !contextLost}
        palette={activePalette}
        dockCollapsed={activeSlidersMinimized}
      />

      {/* Real-Time Recharts Exponential Growth & Golden Ratio Divergence Graph (Fibonacci only) */}
      {patternId === 'fibonacci' && !webglError && !contextLost && (
        <FibonacciGrowthChart
          bloomProgress={bloomProgress}
          angle={activeValues.angle ?? 137.5}
          count={activeValues.count ?? 520}
          dome={activeValues.dome ?? 0.85}
          palette={activePalette}
          dockCollapsed={activeSlidersMinimized}
        />
      )}

      {/* Real-Time Recharts Continuous Pi Convergence Graph (Pi only) */}
      {patternId === 'pi' && !webglError && !contextLost && (
        <PiConvergenceChart
          stats={piStats}
          history={piHistory}
          polygonN={Math.max(3, Math.round(activeValues.polygon ?? 10))}
          palette={activePalette}
          dockCollapsed={activeSlidersMinimized}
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

      {/* Minimal Top-Left Brand + Live Title & Equation */}
      <header className="pointer-events-none fixed top-5 left-5 right-5 z-20 flex items-start justify-between gap-6">
        <div className="min-w-0 max-w-xl">
          <div className="flex items-baseline gap-3">
            <h1 className="font-display text-lg font-medium tracking-tight text-white whitespace-nowrap shrink-0">
              PhiRaum
            </h1>
            <span className="text-neutral-600" aria-hidden="true">
              /
            </span>
            <p className="text-sm font-medium text-neutral-200 truncate">
              {activePattern.title}
            </p>
          </div>
          <p
            className="font-mono-math mt-1 text-[11px] sm:text-xs text-neutral-400 truncate"
            style={{ color: activePalette.accentHex }}
          >
            {activePattern.formatFormula(activeValues)}
          </p>
        </div>

        {/* Minimal Top-Right Spatial View Controls */}
        <div className="pointer-events-auto flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => setSpiralGuideVisible((prev) => !prev)}
            aria-pressed={spiralGuideVisible}
            title={
              spiralGuideVisible
                ? 'Goldene Spirale ausblenden (G)'
                : 'Goldene Spirale einblenden (G)'
            }
            aria-label={
              spiralGuideVisible
                ? 'Goldene Spirale ausblenden'
                : 'Goldene Spirale einblenden'
            }
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white/40 ${
              spiralGuideVisible
                ? 'bg-[#0c0f16]/90 border-white/20 text-white'
                : 'bg-[#0c0f16]/60 border-white/10 text-neutral-400 hover:text-neutral-200'
            }`}
          >
            <svg
              viewBox="0 0 16 16"
              className="w-3.5 h-3.5"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.5}
              strokeLinecap="round"
              aria-hidden="true"
              style={spiralGuideVisible ? { color: activePalette.accentHex } : undefined}
            >
              <path d="M2 13.5 C2 6.8 6.8 2 13.5 2 C13.5 8 9.2 12.2 4.5 12.2 C2.8 12.2 2 10.7 2 9.2 C2 6.4 4.4 4.5 7 4.5 C9.2 4.5 10.5 6 10.5 7.8 C10.5 9.2 9.4 10 8.2 10 C7.3 10 6.8 9.3 6.8 8.6" />
            </svg>
            <span className="hidden lg:inline">φ-Spirale</span>
          </button>

          <button
            type="button"
            onClick={handleToggleWireframe}
            aria-pressed={wireframe}
            title={
              wireframe
                ? 'Vollmodell anzeigen (W)'
                : 'Drahtgittermodell anzeigen (W)'
            }
            aria-label={
              wireframe ? 'Vollmodell anzeigen' : 'Drahtgittermodell anzeigen'
            }
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white/40 ${
              wireframe
                ? 'bg-[#0c0f16]/90 border-white/20 text-white'
                : 'bg-[#0c0f16]/60 border-white/10 text-neutral-400 hover:text-neutral-200'
            }`}
          >
            <Box
              className="w-3.5 h-3.5"
              aria-hidden="true"
              style={wireframe ? { color: activePalette.accentHex } : undefined}
            />
            <span className="hidden lg:inline">Drahtgitter</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setInfoOpen(false);
              setBloomPanelOpen((prev) => !prev);
            }}
            aria-expanded={bloomPanelOpen}
            title="Glow & Bloom anpassen (B zum Umschalten)"
            aria-label="Glow und Bloom Einstellungen"
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white/40 ${
              bloomPanelOpen || bloomConfig.enabled
                ? 'bg-[#0c0f16]/90 border-white/20 text-white'
                : 'bg-[#0c0f16]/60 border-white/10 text-neutral-400 hover:text-neutral-200'
            }`}
          >
            <Sun
              className="w-3.5 h-3.5"
              aria-hidden="true"
              style={
                bloomConfig.enabled
                  ? { color: activePalette.accentHex }
                  : undefined
              }
            />
            <span className="hidden lg:inline">Glow</span>
          </button>

          <button
            type="button"
            onClick={() => setCalloutsVisible((prev) => !prev)}
            aria-pressed={calloutsVisible}
            title={
              calloutsVisible
                ? 'Callouts ausblenden (C)'
                : 'Callouts einblenden (C)'
            }
            aria-label={
              calloutsVisible ? 'Callouts ausblenden' : 'Callouts einblenden'
            }
            className={`hidden md:inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white/40 ${
              calloutsVisible
                ? 'bg-[#0c0f16]/85 border-white/15 text-neutral-100'
                : 'bg-[#0c0f16]/60 border-white/10 text-neutral-400 hover:text-neutral-200'
            }`}
          >
            <Crosshair className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden lg:inline">Callouts</span>
          </button>

          <button
            type="button"
            onClick={handleToggleParticles}
            aria-pressed={particlesVisible}
            title={
              particlesVisible
                ? 'Partikel ausblenden (P)'
                : 'Partikel einblenden (P)'
            }
            aria-label={
              particlesVisible ? 'Partikel ausblenden' : 'Partikel einblenden'
            }
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white/40 ${
              particlesVisible
                ? 'bg-[#0c0f16]/85 border-white/15 text-neutral-100'
                : 'bg-[#0c0f16]/60 border-white/10 text-neutral-400 hover:text-neutral-200'
            }`}
          >
            <Orbit className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden lg:inline">Partikel</span>
          </button>

          <button
            type="button"
            onClick={handleToggleGrid}
            aria-pressed={gridVisible}
            title={gridVisible ? 'Raumraster ausblenden' : 'Raumraster einblenden'}
            aria-label={gridVisible ? 'Raumraster ausblenden' : 'Raumraster einblenden'}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white/40 ${
              gridVisible
                ? 'bg-[#0c0f16]/85 border-white/15 text-neutral-100'
                : 'bg-[#0c0f16]/60 border-white/10 text-neutral-400 hover:text-neutral-200'
            }`}
          >
            <Grid3x3 className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden lg:inline">Raumraster</span>
          </button>

          <button
            type="button"
            onClick={handleToggleAutoOrbit}
            aria-pressed={autoOrbit}
            title={
              autoOrbit
                ? 'Auto-Orbit pausieren (O)'
                : 'Auto-Orbit starten (O)'
            }
            aria-label={
              autoOrbit ? 'Auto-Orbit pausieren' : 'Auto-Orbit starten'
            }
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white/40 ${
              autoOrbit
                ? 'bg-[#0c0f16]/85 border-white/15 text-neutral-100'
                : 'bg-[#0c0f16]/60 border-white/10 text-neutral-400 hover:text-neutral-200'
            }`}
          >
            <RotateCw
              className="w-3.5 h-3.5"
              aria-hidden="true"
              style={autoOrbit ? { color: activePalette.accentHex } : undefined}
            />
            <span className="hidden lg:inline">Orbit</span>
          </button>

          <button
            type="button"
            onClick={handleResetCamera}
            title="Kamera zurücksetzen (R)"
            aria-label="Kamera zurücksetzen"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg bg-[#0c0f16]/85 border border-white/10 text-neutral-300 hover:text-white hover:border-white/20 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white/40"
          >
            <Compass className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden lg:inline">Ansicht</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setBloomPanelOpen(false);
              setInfoOpen((prev) => !prev);
            }}
            aria-expanded={infoOpen}
            title="Über dieses Muster"
            aria-label="Über dieses Muster"
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white/40 ${
              infoOpen
                ? 'bg-white/12 border-white/25 text-white'
                : 'bg-[#0c0f16]/85 border-white/10 text-neutral-300 hover:text-white hover:border-white/20'
            }`}
          >
            <Info className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden lg:inline">Info</span>
          </button>
        </div>
      </header>

      {/* Customizable Post-Processing Glow & Bloom Panel */}
      <BloomPanel
        open={bloomPanelOpen}
        config={bloomConfig}
        palette={activePalette}
        onChange={handleChangeBloomConfig}
        onClose={() => setBloomPanelOpen(false)}
      />

      {/* Optional Compact Context Drawer (Closed by Default for Minimal Viewport) */}
      {infoOpen && (
        <aside
          aria-label="Erläuterung zum Muster"
          className="fixed top-16 right-5 z-20 w-[calc(100vw-40px)] max-w-xs rounded-2xl bg-[#0c0f16]/94 border border-white/12 p-4 text-left"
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
          <p className="mt-2.5 text-[11px] text-neutral-500">
            L Modelle · H Werte · B Glow · W Drahtgitter · G φ-Spirale · O Orbit · P Partikel · M Klang
          </p>
        </aside>
      )}

      {/* Collapsible Left Model Selector Drawer */}
      <ModelSidebar
        open={modelMenuOpen}
        activePatternId={patternId}
        palette={activePalette}
        onToggleOpen={() => setModelMenuOpen((prev) => !prev)}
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
        onOpenModelMenu={() => setModelMenuOpen(true)}
        onChangeValue={handleChangeValue}
        onApplyFourierPreset={handleApplyFourierPreset}
        onResetValues={handleResetValues}
        onResetPi={handleResetPi}
        onSelectPalette={handleSelectPalette}
        onTogglePlaying={handleTogglePlaying}
        onToggleSlidersMinimized={() =>
          setMinimizedByPattern((prev) => ({
            ...prev,
            [patternId]: !prev[patternId],
          }))
        }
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
