export interface RenderRequest {
  type: 'render';
  format: 'midi' | 'wav';
  recipe: string;
  section?: number;
  phrase?: number;
}

export function renderTake(
  request: RenderRequest, signal: AbortSignal, progress: (value: number) => void,
): Promise<{ data: ArrayBuffer; fallback: boolean }> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) return reject(new DOMException('Cancelled', 'AbortError'));
    const frame = document.createElement('iframe');
    frame.hidden = true;
    frame.title = 'Audio renderer';
    frame.src = import.meta.env.BASE_URL + 'render.html';
    let lastProgress = 0;
    let timeout: number;
    // A long, slow piece can legitimately take minutes on a phone.
    function watch() {
      clearTimeout(timeout);
      timeout = window.setTimeout(() => finish(new Error('Export stalled. Try a shorter selection.')), 180000);
    }
    const abort = () => finish(new DOMException('Cancelled', 'AbortError'));
    function finish(error?: Error) {
      clearTimeout(timeout);
      window.removeEventListener('message', receive);
      signal.removeEventListener('abort', abort);
      frame.remove();
      if (error) reject(error);
    }
    function receive(event: MessageEvent) {
      if (event.source !== frame.contentWindow || event.origin !== location.origin) return;
      const result = event.data;
      if (result?.ready) frame.contentWindow!.postMessage(request, location.origin);
      else if (typeof result?.progress === 'number' && result.progress > lastProgress) {
        watch();
        lastProgress = result.progress;
        progress(lastProgress);
      }
      else if (result?.error) finish(new Error(result.error));
      else if (result?.data instanceof ArrayBuffer) {
        finish();
        resolve(result);
      }
    }
    signal.addEventListener('abort', abort, { once: true });
    window.addEventListener('message', receive);
    watch();
    document.body.append(frame);
  });
}
