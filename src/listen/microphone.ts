import processor from './mic.worklet.js?url&no-inline';

export interface Microphone {
  sampleRate: number;
  close(): void;
}

/** Open the microphone only for as long as someone is humming. The audio is
 * analyzed on this page and dropped. It is never recorded, mixed or sent. */
export async function openMicrophone(ctx: AudioContext, receive: (samples: Float32Array) => void): Promise<Microphone> {
  if (!navigator.mediaDevices?.getUserMedia || !ctx.audioWorklet) throw new Error('This browser cannot listen to a microphone.');
  // Call processing is made for speech over a line. It pumps and gates a hum.
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
  });
  const close = () => stream.getTracks().forEach(track => track.stop());
  try {
    await ctx.audioWorklet.addModule(processor);
    const source = ctx.createMediaStreamSource(stream);
    const tap = new AudioWorkletNode(ctx, 'thang-mic', {
      numberOfOutputs: 0, channelCount: 1, channelCountMode: 'explicit',
    });
    tap.port.onmessage = ({ data }: MessageEvent<Float32Array>) => receive(data);
    source.connect(tap);
    return {
      sampleRate: ctx.sampleRate,
      close() {
        tap.port.onmessage = null;
        source.disconnect();
        // Let the processor go. It would otherwise live as long as the context.
        tap.port.postMessage('close');
        close();
      },
    };
  } catch (error) {
    close();
    throw error;
  }
}
