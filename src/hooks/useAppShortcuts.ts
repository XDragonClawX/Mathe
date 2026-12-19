import { useEffect } from 'react';
import { CameraPreset } from '../engine/MathSceneController';
import { is2DPattern, supports2DAnalysis, supportsSpiralGuide } from '../patterns/categories';
import { PatternId } from '../patterns/types';

interface UseAppShortcutsOptions {
  helpOpen: boolean;
  paletteOpen: boolean;
  patternId: PatternId;
  presenting: boolean;
  endPresentation: () => void;
  startPresentation: () => void;
  stepPresentation: (step: 1 | -1) => void;
  toggleFullscreen: () => void;
  handleResetCamera: () => void;
  handleApplyCameraPreset: (preset: CameraPreset) => void;
  handleToggleAutoOrbit: () => void;
  handleToggleCallouts: () => void;
  handleToggleClipping: () => void;
  handleToggleMeasure: () => void;
  handleToggleGlow: () => void;
  handleToggleParticles: () => void;
  handleTogglePlaying: () => void;
  handleToggleSound: () => void;
  handleToggleSpiral: () => void;
  handleToggleAxes: () => void;
  handleToggleTangent: () => void;
  handleToggleIntegral: () => void;
  handleToggleWireframe: () => void;
  showShortcuts: () => void;
  toggleCommandPalette: () => void;
  toggleModelMenu: () => void;
  openLearn: () => void;
  toggleValues: () => void;
  closeMenus: () => void;
  undoValues: () => void;
  redoValues: () => void;
}

export function useAppShortcuts(opts: UseAppShortcutsOptions): void {
  const {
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
    closeMenus,
    undoValues,
    redoValues,
  } = opts;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (document.querySelector('[data-walk]')) return;
      if ((e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (!helpOpen) toggleCommandPalette();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && !e.altKey) {
        const key = e.key.toLowerCase();
        const t = e.target as HTMLElement | null;
        const typing =
          !!t &&
          (['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName) || t.isContentEditable) &&
          (t as HTMLInputElement).type !== 'range';
        if (!typing && !helpOpen && !paletteOpen && (key === 'z' || key === 'y')) {
          e.preventDefault();
          if (key === 'y' || e.shiftKey) redoValues();
          else undoValues();
          return;
        }
      }
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (helpOpen || paletteOpen) return;
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) {
        return;
      }
      if (e.key === '/') {
        e.preventDefault();
        toggleCommandPalette();
        return;
      }
      if (e.code === 'Space') {
        if (target?.closest('button')?.matches(':focus-visible')) return;
        e.preventDefault();
        handleTogglePlaying();
      } else if (e.key === 'Escape') {
        closeMenus();
        if (presenting) endPresentation();
      } else if (presenting && e.key === 'ArrowRight') {
        stepPresentation(1);
      } else if (presenting && e.key === 'ArrowLeft') {
        stepPresentation(-1);
      } else if (presenting && ['?', 'l', 'h'].includes(e.key.toLowerCase())) {
        return;
      } else if (e.key === '?') {
        showShortcuts();
      } else {
        const actions: Record<string, () => void> = {
          e: openLearn,
          l: toggleModelMenu,
          h: toggleValues,
          c: handleToggleCallouts,
          g: () => {
            if (supportsSpiralGuide(patternId)) handleToggleSpiral();
          },
          w: handleToggleWireframe,
          a: () => {
            if (!is2DPattern(patternId)) handleToggleAxes();
          },
          t: () => {
            if (supports2DAnalysis(patternId)) handleToggleTangent();
          },
          i: () => {
            if (supports2DAnalysis(patternId)) handleToggleIntegral();
          },
          s: handleToggleClipping,
          d: handleToggleMeasure,
          b: handleToggleGlow,
          p: handleToggleParticles,
          o: handleToggleAutoOrbit,
          r: handleResetCamera,
          '1': () => handleApplyCameraPreset('top'),
          '2': () => handleApplyCameraPreset('front'),
          '3': () => handleApplyCameraPreset('side'),
          '4': () => handleApplyCameraPreset('close'),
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
    closeMenus,
    undoValues,
    redoValues,
  ]);
}
