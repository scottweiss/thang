import { yieldToPlayer } from './yield';

const CHUNK = 262144;

export type StereoAudio = Pick<AudioBuffer, 'sampleRate' | 'length' | 'getChannelData'>;

/** A live excerpt can start and end in the middle of a sustained note. */
export function softenEdges(buffer: StereoAudio) {
  const frames = Math.min(Math.floor(buffer.length / 2), Math.round(buffer.sampleRate * 0.008));
  for (let channel = 0; channel < 2; channel++) {
    const samples = buffer.getChannelData(channel);
    for (let i = 0; i < frames; i++) {
      const gain = 0.5 - 0.5 * Math.cos(Math.PI * i / frames);
      samples[i] *= gain;
      samples[buffer.length - 1 - i] *= gain;
    }
  }
}

/** Interleaved stereo PCM16. Leave 1 dB of peak headroom, with bounded
 * makeup gain so a sparse tail or near-silence never becomes full scale. */
export async function encodeWav(buffer: StereoAudio, start = 0, length = buffer.length - start): Promise<ArrayBuffer> {
  const data = new ArrayBuffer(44 + length * 4);
  const out = new DataView(data);
  const ascii = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) out.setUint8(offset + i, str.charCodeAt(i));
  };
  ascii(0, 'RIFF');
  out.setUint32(4, data.byteLength - 8, true);
  ascii(8, 'WAVEfmt ');
  out.setUint32(16, 16, true);
  out.setUint16(20, 1, true);
  out.setUint16(22, 2, true);
  out.setUint32(24, buffer.sampleRate, true);
  out.setUint32(28, buffer.sampleRate * 4, true);
  out.setUint16(32, 4, true);
  out.setUint16(34, 16, true);
  ascii(36, 'data');
  out.setUint32(40, data.byteLength - 44, true);

  const left = buffer.getChannelData(0);
  const right = buffer.getChannelData(1);
  let peak = 0;
  for (let offset = 0; offset < length; offset += CHUNK) {
    if (offset) await yieldToPlayer();
    const end = start + Math.min(offset + CHUNK, length);
    for (let i = start + offset; i < end; i++) peak = Math.max(peak, Math.abs(left[i]), Math.abs(right[i]));
  }
  if (!Number.isFinite(peak) || peak < 0.0001) throw new Error('No sound in the selected bars. Check the mixer and try again.');
  const gain = Math.min(4, 0.891 / peak) * 32767;
  for (let offset = 0; offset < length; offset += CHUNK) {
    if (offset) await yieldToPlayer();
    const end = Math.min(offset + CHUNK, length);
    for (let i = offset; i < end; i++) {
      out.setInt16(44 + i * 4, Math.round(left[i + start] * gain), true);
      out.setInt16(46 + i * 4, Math.round(right[i + start] * gain), true);
    }
  }
  return data;
}
