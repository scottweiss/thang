let initialized = false;
let strudelReady = false;
let strudelEvaluate: ((code: string, autoplay?: boolean) => Promise<any>) | null = null;
let strudelHush: (() => void) | null = null;
let repl: any = null;
let masterAnalyser: AnalyserNode | null = null;

export async function initStrudel(): Promise<void> {
  if (initialized) return;
  initialized = true;

  const mod = await import('@strudel/web');
  repl = await mod.initStrudel();

  // Register GM soundfonts using @strudel/web's own registerSound.
  //
  // Why not just call registerSoundfonts() from @strudel/soundfonts?
  // Because Vite pre-bundles @strudel/web and @strudel/soundfonts separately,
  // each getting their own copy of superdough with its own soundMap.
  // registerSoundfonts() writes to @strudel/soundfonts' soundMap, but
  // playback reads from @strudel/web's soundMap — so sounds aren't found.
  //
  // Fix: use @strudel/web's registerSound + getFontBufferSource from
  // @strudel/soundfonts (which only does audio buffer loading, no soundMap).
  const sfMod: any = await import('@strudel/soundfonts');
  const { getFontBufferSource } = sfMod;
  // gm.mjs is the GM instrument → font file mapping
  const gmData: Record<string, string[]> = (await import(
    /* @vite-ignore */ '@strudel/soundfonts/gm.mjs'
  )).default;

  const {
    registerSound,
    getAudioContext,
    getADSRValues,
    getParamADSR,
    getSoundIndex,
    getVibratoOscillator,
    getPitchEnvelope,
    onceEnded,
    releaseAudioNode,
  } = mod as any;

  for (const [name, fonts] of Object.entries(gmData)) {
    registerSound(
      name,
      async (time: number, value: any, onended: () => void) => {
        const [attack, decay, sustain, release] = getADSRValues([
          value.attack, value.decay, value.sustain, value.release,
        ]);
        const { duration } = value;
        const n = getSoundIndex(value.n, fonts.length);
        const font = fonts[n];
        const ctx = getAudioContext();
        const bufferSource = await getFontBufferSource(font, value, ctx);
        bufferSource.start(time);
        const envGain = ctx.createGain();
        const node = bufferSource.connect(envGain);
        const holdEnd = time + duration;
        getParamADSR(node.gain, attack, decay, sustain, release, 0, 0.3, time, holdEnd, 'linear');
        const envEnd = holdEnd + release + 0.01;
        const vibratoHandle = getVibratoOscillator(bufferSource.detune, value, time);
        getPitchEnvelope(bufferSource.detune, value, time, holdEnd);
        bufferSource.stop(envEnd);
        const stop = () => {};
        onceEnded(bufferSource, () => {
          releaseAudioNode(bufferSource);
          vibratoHandle?.stop();
          onended();
        });
        return { node, stop, nodes: { source: [bufferSource], ...vibratoHandle?.nodes } };
      },
      { type: 'soundfont', prebake: true, fonts },
    );
  }

  strudelEvaluate = mod.evaluate;
  strudelHush = mod.hush;

  // Load dirt-samples for drums (bd, sd, hh, oh, cp, etc.)
  await mod.samples('github:tidalcycles/dirt-samples');
  // Drum-machine kits (TR-909, TR-808, LinnDrum, MPC60, ...) selected per mood via .bank()
  await mod.samples('https://raw.githubusercontent.com/felixroos/dough-samples/main/tidal-drum-machines.json');

  installMasterChain(mod, getAudioContext);

  strudelReady = true;
}

export function isReady(): boolean {
  return strudelReady;
}

export async function evaluate(code: string): Promise<any> {
  if (!strudelReady || !strudelEvaluate) {
    throw new Error('Strudel not initialized');
  }
  return strudelEvaluate(code);
}

export function hush(): void {
  if (strudelHush) {
    strudelHush();
  }
}

/** Current scheduler position in cycles (1 cycle = 1 bar). 0 when not started. */
export function nowCycle(): number {
  return repl?.scheduler?.now?.() ?? 0;
}

/** Analyser on the final output (after the limiter), or null before init. Used for metering and visuals. */
export function getMasterAnalyser(): AnalyserNode | null {
  return masterAnalyser;
}

/**
 * Put a gentle limiter between superdough's master gain and the speakers so
 * dense sections (supersaw stacks, kick+bass) cannot clip, then tap the result
 * with an analyser.
 */
function installMasterChain(mod: any, getCtx: () => AudioContext): void {
  try {
    const controller = mod.getSuperdoughAudioController();
    const gain: GainNode = controller.output.destinationGain;
    const ctx = getCtx();
    const limiter = new DynamicsCompressorNode(ctx, {
      threshold: -6, knee: 6, ratio: 12, attack: 0.003, release: 0.12,
    });
    const analyser = new AnalyserNode(ctx, { fftSize: 2048, smoothingTimeConstant: 0.6 });
    gain.disconnect();
    gain.connect(limiter);
    limiter.connect(analyser);
    analyser.connect(ctx.destination);
    masterAnalyser = analyser;
  } catch (err) {
    console.warn('[bridge] master limiter not installed:', err);
  }
}
