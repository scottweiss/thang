import processor from './recent.worklet.js?url&no-inline';
import type { StereoAudio } from '../export/wav';

type Block = Float32Array<ArrayBuffer>;

/** Retain only the last 30 seconds of the live mix. Pause freezes the audio
 * graph, so wall time spent away from the player never dilutes this window. */
export class RecentMix {
  private blocks: Block[] = [];
  private end = 0;

  constructor(private rate: number) {}

  clear() {
    this.blocks = [];
    this.end = 0;
  }

  /** Each block holds a left channel followed by a right channel. Return
   * the expired storage to the audio thread as soon as it falls out of range. */
  push(block: Block, end: number): Block | undefined {
    const frames = block.length / 2;
    if (end - frames !== this.end) this.clear();
    this.end = end;
    if (!this.blocks.length && !block.some(sample => Math.abs(sample) > 0.00001)) return block;
    this.blocks.push(block);
    if (this.blocks.length > Math.ceil(this.rate * 30 / frames)) return this.blocks.shift();
  }

  /** Freeze the selection at dialog open, before future blocks replace it. */
  snapshot(): StereoAudio | undefined {
    if (!this.blocks.length) return;
    const frames = this.blocks[0].length / 2;
    const available = frames * this.blocks.length;
    const length = Math.min(this.rate * 30, available);
    const channels = [0, 1].map(channel => {
      const samples = new Float32Array(length);
      let offset = 0;
      for (const block of this.blocks) {
        const first = channel * frames;
        const skip = offset === 0 ? available - length : 0;
        samples.set(block.subarray(first + skip, first + frames), offset);
        offset += frames - skip;
      }
      return samples;
    });
    return { sampleRate: this.rate, length, getChannelData: channel => channels[channel] };
  }

  async connect(source: AudioNode) {
    const ctx = source.context;
    await ctx.audioWorklet.addModule(processor);
    const tap = new AudioWorkletNode(ctx, 'thang-recent', {
      numberOfOutputs: 0, channelCount: 2, channelCountMode: 'explicit',
    });
    const lend = (block = new Float32Array(2 * 2048)) => tap.port.postMessage(block, [block.buffer]);
    tap.port.onmessage = ({ data }: MessageEvent<{ block: Block; end: number }>) => lend(this.push(data.block, data.end));
    tap.onprocessorerror = () => {
      source.disconnect(tap);
      tap.port.close();
      this.clear();
    };
    for (let i = 0; i < 32; i++) lend();
    source.connect(tap);
  }
}
