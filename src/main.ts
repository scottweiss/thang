import { Engine2Runtime } from './engine2/runtime';
import { decodeTake } from './engine2/take';
import { setupUI } from './ui/controls';
import { read } from './ui/library';
import { nowCycle, getMasterAnalyser } from './strudel/bridge';
import './ui/styles.css';

const runtime = new Engine2Runtime(decodeTake(location.hash) ?? decodeTake(read('last') ?? ''));
setupUI(document.getElementById('app')!, runtime);
window.addEventListener('online', () => runtime.recover());
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) runtime.recover();
});

if (import.meta.env.DEV) {
  Object.assign(window, { thang: { runtime, nowCycle, getMasterAnalyser } });
}
