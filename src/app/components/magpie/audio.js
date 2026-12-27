/**
 * audio.js: play a run of samples the page has just worked out.
 *
 * One at a time: starting another stops the last. Nothing plays until someone
 * presses a button, and it's kept well under full, because a drum starts loud.
 */

import { useCallback, useEffect, useRef, useState } from 'react';

import { RATE } from '../../lib/magpie-dsp.js';

let context = null;
let playing = null;

function stop() {
  if (!playing) return;
  const { source, ended } = playing;
  playing = null;
  source.onended = null;
  try { source.stop(); } catch (e) { /* it had finished already */ }
  ended();
}

function play(samples, ended) {
  stop();
  const Context = window.AudioContext || window.webkitAudioContext;
  if (!Context) return false;
  context = context || new Context();
  context.resume();
  const buffer = context.createBuffer(1, samples.length, RATE);
  buffer.getChannelData(0).set(samples);
  const source = context.createBufferSource();
  const level = context.createGain();
  level.gain.value = 0.5;
  source.buffer = buffer;
  source.connect(level).connect(context.destination);
  source.onended = () => { playing = null; ended(); };
  source.start();
  playing = { source, ended };
  return true;
}

/** `start(samples)` plays them; `on` is true until they end. */
export function usePlayer() {
  const [on, setOn] = useState(false);
  const mine = useRef(false);
  const done = useCallback(() => { mine.current = false; setOn(false); }, []);
  useEffect(() => () => { if (mine.current) stop(); }, []);
  const start = useCallback((samples) => {
    if (play(samples, done)) { mine.current = true; setOn(true); }
  }, [done]);
  return { on, start };
}
