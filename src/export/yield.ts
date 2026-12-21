/** The export frame shares a thread with the player. A resolved promise
 * only yields to other microtasks, which can starve the audio scheduler.
 * Post a task between chunks without relying on background page timers. */
export function yieldToPlayer(): Promise<void> {
  return new Promise(resolve => {
    const { port1, port2 } = new MessageChannel();
    port1.onmessage = () => {
      port1.close();
      port2.close();
      resolve();
    };
    port2.postMessage(null);
  });
}
