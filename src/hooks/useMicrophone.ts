import { RefObject, useCallback, useEffect, useRef, useState } from 'react';
import { micErrorText, MicInput } from '../audio/MicInput';
import { MicMapper, micModel } from '../audio/micMapping';
import { MathSceneController } from '../engine/MathSceneController';
import { AllPatternValues, PatternId } from '../patterns/types';

export interface MicLive {
  level: number;
  frequency: number | null;
  /** Slider values currently set by the microphone */
  values: Record<string, number>;
}

const SILENT: MicLive = { level: 0, frequency: null, values: {} };
const DISPLAY_INTERVAL_MS = 80;

/** Drives the active model from the microphone without touching saved values. */
export function useMicrophone(
  patternId: PatternId,
  valuesRef: RefObject<AllPatternValues>,
  controllerRef: RefObject<MathSceneController | null>
) {
  const [status, setStatus] = useState<'off' | 'starting' | 'on'>('off');
  const [error, setError] = useState('');
  const [live, setLive] = useState<MicLive>(SILENT);
  const inputRef = useRef<MicInput | null>(null);
  const requestRef = useRef(0);
  const supported = micModel(patternId) !== null;

  const stop = useCallback(() => {
    requestRef.current++;
    inputRef.current?.close();
    inputRef.current = null;
    setStatus('off');
    setLive(SILENT);
  }, []);

  const start = useCallback(async () => {
    setError('');
    if (!MicInput.isSupported()) {
      setError('Das Mikrofon geht nur über https oder auf diesem Rechner (localhost).');
      return;
    }
    const request = ++requestRef.current;
    setStatus('starting');
    try {
      const input = await MicInput.open(stop);
      // Switched off again while the browser was still asking
      if (request !== requestRef.current) {
        input.close();
        return;
      }
      inputRef.current = input;
      setStatus('on');
    } catch (err) {
      if (request !== requestRef.current) return;
      setStatus('off');
      setError(micErrorText(err));
    }
  }, [stop]);

  useEffect(() => {
    if (status !== 'on') return;
    const mapper = new MicMapper();
    let frame = 0;
    let last = performance.now();
    let lastDisplay = 0;

    const tick = (now: number) => {
      const input = inputRef.current;
      if (!input) return;
      const reading = input.read();
      const driven = mapper.map(patternId, reading, Math.min(0.1, (now - last) / 1000));
      last = now;
      controllerRef.current?.setLiveValues(patternId, {
        ...valuesRef.current[patternId],
        ...driven,
      });
      if (now - lastDisplay > DISPLAY_INTERVAL_MS) {
        lastDisplay = now;
        setLive({ level: reading.level, frequency: reading.frequency, values: driven });
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(frame);
      // Back to the slider values the user had chosen
      controllerRef.current?.setLiveValues(patternId, valuesRef.current[patternId]);
    };
  }, [status, patternId, valuesRef, controllerRef]);

  // Release the microphone when the model cannot use it
  useEffect(() => {
    setError('');
    if (!supported) stop();
  }, [patternId, supported, stop]);

  useEffect(
    () => () => {
      requestRef.current++;
      inputRef.current?.close();
    },
    []
  );

  return { status, error, live, start, stop };
}
