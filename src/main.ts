import { initStrudel, nowCycle, getMasterAnalyser } from './strudel/bridge';
import { Engine2Runtime } from './engine2/runtime';
import { setupUI } from './ui/controls';
import { Visualizer } from './ui/visualizer';

const app = document.getElementById('app')!;
const runtime = new Engine2Runtime();
const visualizer = new Visualizer(document.body);

const { updateState } = setupUI(app, {
  onPlay: async () => {
    await initStrudel();
    await runtime.start('downtempo');
    visualizer.start();
  },
  onStop: () => {
    runtime.stop();
    visualizer.stop();
  },
  onMoodChange: (mood) => {
    void runtime.setMood(mood);
  },
  onSkipPhrase: () => {
    void runtime.skipPhrase();
  },
  onSkipSection: () => {
    void runtime.skipSection();
  },
});

runtime.onState((state) => {
  updateState(state);
  visualizer.update(state);
});

(window as any).thang = { runtime, nowCycle, getMasterAnalyser };
