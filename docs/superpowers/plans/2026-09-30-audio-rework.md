# Audio Rework Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Lock the engine to Strudel's scheduler clock, replace synth-style GM soundfont voices with native Strudel synths, and add feel (velocity accents, swing, nudge), a shared effects space with kick ducking, a master limiter, and drum-machine kits.

**Architecture:** The engine stops counting wall-clock time and instead reads the scheduler's cycle position. Every evaluation sends Strudel an `arrange([cur],[next]).late(startCycle)` program that covers two phrases, so the audio is always at least one full phrase ahead of the engine and a late or throttled re-evaluation can never cause a gap. Voice, feel, bus and drum changes live in `Instrument` fields that `performer.ts` turns into Strudel controls; moods opt in by editing their `pickVoicing()`.

**Tech Stack:** TypeScript, Vite, Vitest 3, `@strudel/web` 1.3 (core, mini, transpiler, superdough).

**Spec:** `docs/superpowers/specs/2026-09-30-audio-rework-design.md`

**Spec amendments decided while planning** (the spec is updated in Task 9):
- Skip buttons and mood changes re-anchor the new phrase at the current cycle immediately, not at the next bar line.
- There is no per-voice compressor. The master limiter is a `DynamicsCompressorNode` inserted after superdough's `destinationGain` in `bridge.ts`.
- Shared space uses two fixed orbits (`ORBIT_SPACE = 1` for all pitched voices, `ORBIT_DRUMS = 2` for drums) and `delaysync` for tempo-synced delay.

## Global Constraints

- One bar equals one Strudel cycle. `cps = tempo / 240`. Phrases are 4 bars (4 cycles).
- Phrase patterns keep using `.slow(4)`. Only the wrapping code changes.
- The engine's absolute cycle values are quantized to 1/1000 (`quantizeCycle`) so the string sent to Strudel and the engine's own state always agree.
- `renderPhrase` output for equal input must stay deterministic (no `Math.random()` at render time).
- Do not stage or commit `.audit/` (untracked screenshots).
- Keep the existing `Engine2` public methods working (`advance`, `getPattern`, `skipPhrase`, `skipSection`, `snapshot`, `resetPiece`), because the current tests use them.

## Review Focus

- **Hidden tab / throttled timer:** the engine jumps several bars in one `syncToCycle` call. It must advance through every phrase boundary, land on a consistent section/phrase, and keep `phraseStartCycle` exact. (Task 2)
- **Stop then Play:** the scheduler cycle restarts at 0, so `beginAt(0)` must fully reset phrase timing. (Task 2, Task 3)
- **Stale `now()` right after start:** `scheduler.now()` can return a stale value before the first tick after a restart. `sanitizeCycle` must return 0 for that window and for negative or non-finite input. (Task 1)
- **Mood switch to a different tempo while playing:** the scheduled code must carry the new `setCps` value and the new start cycle. (Task 2)
- **Section with no active roles:** `renderPhrase` returns `silence`, and `arrange([4, silence], ...)` must still evaluate. (Task 1)

---

### Task 1: Schedule program builder and clock helpers

**Files:**
- Create: `src/engine2/schedule.ts`
- Create: `src/engine2/test-support/strudel-eval.ts`
- Create: `src/engine2/schedule.test.ts`
- Modify: `package.json` (dev dependencies)

**Interfaces:**
- Produces:
  - `quantizeCycle(c: number): number`
  - `sanitizeCycle(raw: number, msSinceStart: number): number`
  - `interface ScheduleInput { cps: number; startCycle: number; currentBars: number; current: string; nextBars?: number; next?: string }`
  - `buildScheduleCode(input: ScheduleInput): string`
  - test helper `evalPattern(code: string): Promise<any>` returning a Strudel `Pattern`

- [ ] **Step 1: Make the Strudel packages direct dev dependencies**

Run: `cd /Users/scott/dev/thang && npm ls @strudel/core @strudel/mini @strudel/transpiler`
Expected: all three listed (installed transitively). Then:

Run: `npm i -D @strudel/core @strudel/mini @strudel/transpiler`
Expected: `package.json` devDependencies now list them. If npm pulls a second copy of `@strudel/core` (check with `npm ls @strudel/core` showing two versions), pin each to the version that `@strudel/web` already uses.

- [ ] **Step 2: Write the Strudel evaluation helper**

```ts
// src/engine2/test-support/strudel-eval.ts
import * as core from '@strudel/core';
import * as mini from '@strudel/mini';
import { transpiler } from '@strudel/transpiler';

let ready: Promise<unknown> | null = null;

/** Evaluate Strudel code in node (no audio) and return the resulting Pattern. */
export async function evalPattern(code: string): Promise<any> {
  if (!ready) {
    ready = (async () => {
      mini.miniAllStrings();
      await (core as any).evalScope(core, mini, { setCps: () => {} });
    })();
  }
  await ready;
  const { pattern } = await (core as any).evaluate(code, transpiler);
  return pattern;
}

/** Onset events of a pattern between two cycles, as { begin, value }. */
export function onsets(pattern: any, from: number, to: number) {
  return pattern
    .queryArc(from, to)
    .filter((h: any) => h.hasOnset())
    .map((h: any) => ({ begin: Number(h.whole.begin), value: h.value }))
    .sort((a: any, b: any) => a.begin - b.begin);
}
```

- [ ] **Step 3: Write the failing tests**

```ts
// src/engine2/schedule.test.ts
import { describe, it, expect } from 'vitest';
import { buildScheduleCode, quantizeCycle, sanitizeCycle } from './schedule';
import { evalPattern, onsets } from './test-support/strudel-eval';

describe('quantizeCycle', () => {
  it('rounds to 1/1000', () => {
    expect(quantizeCycle(2.50049)).toBe(2.5);
    expect(quantizeCycle(4)).toBe(4);
  });
});

describe('sanitizeCycle', () => {
  it('returns 0 during the stale window right after start', () => {
    expect(sanitizeCycle(57.3, 100)).toBe(0);
  });
  it('returns 0 for negative or non-finite readings', () => {
    expect(sanitizeCycle(-1, 1000)).toBe(0);
    expect(sanitizeCycle(NaN, 1000)).toBe(0);
    expect(sanitizeCycle(Infinity, 1000)).toBe(0);
  });
  it('passes through a sane reading', () => {
    expect(sanitizeCycle(12.25, 1000)).toBe(12.25);
  });
});

describe('buildScheduleCode', () => {
  it('places current and next phrase on absolute cycles', async () => {
    const code = buildScheduleCode({
      cps: 0.5, startCycle: 2.5,
      currentBars: 4, current: 'note("c3").slow(4)',
      nextBars: 4, next: 'note("e3").slow(4)',
    });
    const p = await evalPattern(code);
    const hits = onsets(p, 0, 10).map((h: any) => [h.begin, h.value.note]);
    expect(hits).toEqual([[2.5, 'c3'], [6.5, 'e3']]);
  });

  it('carries the tempo', () => {
    const code = buildScheduleCode({ cps: 0.6, startCycle: 0, currentBars: 4, current: 'silence' });
    expect(code).toContain('setCps(0.6000)');
  });

  it('evaluates when a section has no active roles (silence)', async () => {
    const code = buildScheduleCode({
      cps: 0.5, startCycle: 0,
      currentBars: 4, current: 'silence',
      nextBars: 4, next: 'note("c3").slow(4)',
    });
    const p = await evalPattern(code);
    expect(onsets(p, 0, 8).map((h: any) => h.begin)).toEqual([4]);
  });
});
```

- [ ] **Step 4: Run tests to verify they fail**

Run: `npx vitest run src/engine2/schedule.test.ts`
Expected: FAIL (`./schedule` not found). If instead the failure is in `strudel-eval.ts` (for example `core.evaluate is not a function`), fix the helper first; `evaluate` lives in `@strudel/core/evaluate.mjs` and is re-exported from the package index.

- [ ] **Step 5: Implement**

```ts
// src/engine2/schedule.ts
/**
 * Scheduling helpers. One bar = one Strudel cycle.
 *
 * Every evaluation sends Strudel a program covering the CURRENT phrase and
 * the NEXT one, anchored to an absolute cycle with `.late(startCycle)`.
 * Re-evaluating at a phrase boundary only appends the following phrase; the
 * events already being played are identical, so nothing restarts.
 */

const QUANTUM = 1000;

export function quantizeCycle(c: number): number {
  return Math.round(c * QUANTUM) / QUANTUM;
}

/** Ignore scheduler readings for this long after (re)start; `now()` is stale until the first tick. */
const STALE_WINDOW_MS = 250;

export function sanitizeCycle(raw: number, msSinceStart: number): number {
  if (!Number.isFinite(raw) || raw < 0 || msSinceStart < STALE_WINDOW_MS) return 0;
  return raw;
}

export interface ScheduleInput {
  cps: number;
  startCycle: number;
  currentBars: number;
  current: string;
  nextBars?: number;
  next?: string;
}

export function buildScheduleCode(input: ScheduleInput): string {
  const sections = [`[${input.currentBars}, ${input.current}]`];
  if (input.next !== undefined) {
    sections.push(`[${input.nextBars ?? input.currentBars}, ${input.next}]`);
  }
  return [
    `setCps(${input.cps.toFixed(4)})`,
    `arrange(`,
    sections.join(',\n'),
    `).late(${quantizeCycle(input.startCycle)})`,
  ].join('\n');
}
```

- [ ] **Step 6: Run tests to verify they pass**

Run: `npx vitest run src/engine2/schedule.test.ts`
Expected: PASS (all). If the first `buildScheduleCode` test yields different onset times, print `onsets(p, 0, 10)` and stop: the `arrange`/`late` semantics in the installed Strudel version differ from the design, and the design must be revisited before continuing.

- [ ] **Step 7: Commit**

```bash
git add package.json package-lock.json src/engine2/schedule.ts src/engine2/schedule.test.ts src/engine2/test-support/strudel-eval.ts
git commit -m "feat: add absolute-cycle schedule builder and clock helpers" -m "Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>"
```

---

### Task 2: Engine cycle clock

**Files:**
- Modify: `src/engine2/engine.ts` (class `Engine2`, lines ~188-365)
- Modify: `src/engine2/engine.test.ts` (append a new `describe`)

**Interfaces:**
- Consumes: `buildScheduleCode`, `quantizeCycle` from Task 1.
- Produces on `Engine2`:
  - `beginAt(cycle: number): void`
  - `getPhraseStartCycle(): number`
  - `syncToCycle(cycle: number): boolean` (true if a phrase boundary was crossed)
  - `getScheduledCode(): string`
  - `skipPhrase(atCycle?: number): void` and `skipSection(atCycle?: number): void` (default: re-anchor at the current position)
  - existing `advance(dt)` now delegates to `syncToCycle`

- [ ] **Step 1: Write the failing tests**

Append to `src/engine2/engine.test.ts`:

```ts
describe('engine2 cycle clock', () => {
  it('crosses a phrase boundary exactly at start + bars', () => {
    const e = new Engine2('lofi');
    e.beginAt(10);
    expect(e.syncToCycle(13.9)).toBe(false);
    expect(e.getPhraseStartCycle()).toBe(10);
    expect(e.syncToCycle(14)).toBe(true);
    expect(e.getPhraseStartCycle()).toBe(14);
  });

  it('advances through several boundaries in one call (throttled timer)', () => {
    const e = new Engine2('lofi');
    e.beginAt(0);
    expect(e.syncToCycle(4 * 9 + 1)).toBe(true);
    expect(e.getPhraseStartCycle()).toBe(36);
    expect(e.getPhrasePosition()).toBeCloseTo(1, 5);
  });

  it('restart at cycle 0 resets phrase timing', () => {
    const e = new Engine2('lofi');
    e.beginAt(0);
    e.syncToCycle(30);
    e.beginAt(0);
    expect(e.getPhraseStartCycle()).toBe(0);
    expect(e.getPhrasePosition()).toBe(0);
    expect(e.syncToCycle(3.5)).toBe(false);
  });

  it('never goes backwards if the clock reading is behind the anchor', () => {
    const e = new Engine2('lofi');
    e.beginAt(8);
    expect(e.syncToCycle(2)).toBe(false);
    expect(e.getPhrasePosition()).toBe(0);
  });

  it('skipPhrase re-anchors at the current cycle', () => {
    const e = new Engine2('lofi');
    e.beginAt(0);
    e.syncToCycle(2);
    e.skipPhrase();
    expect(e.getPhraseStartCycle()).toBe(2);
    expect(e.getPhrasePosition()).toBe(0);
  });

  it('skipSection cycles intro->build->peak->breakdown->groove->build', () => {
    const e = new Engine2('lofi');
    const seen: string[] = [e.getSectionType()];
    for (let i = 0; i < 5; i++) { e.skipSection(); seen.push(e.getSectionType()); }
    expect(seen).toEqual(['intro', 'build', 'peak', 'breakdown', 'groove', 'build']);
  });

  it('skipPhrase wraps after the last section the same way as skipSection', () => {
    const e = new Engine2('lofi');
    for (let i = 0; i < 4; i++) e.skipSection();          // groove
    const phrases = e.getPiece().sections[4].phrases.length;
    for (let i = 0; i < phrases; i++) e.skipPhrase();
    expect(e.getSectionType()).toBe('build');
  });

  it('scheduled code anchors to the start cycle and carries the tempo', () => {
    const e = new Engine2('trance');
    e.beginAt(12);
    const code = e.getScheduledCode();
    expect(code).toContain(`setCps(${(e.getTempo() / 240).toFixed(4)})`);
    expect(code).toContain('arrange(');
    expect(code).toContain('.late(12)');
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run src/engine2/engine.test.ts -t "cycle clock"`
Expected: FAIL (`beginAt is not a function`).

- [ ] **Step 3: Implement**

In `src/engine2/engine.ts` add the import and replace the body of the class members listed. Add to the imports:

```ts
import { buildScheduleCode, quantizeCycle } from './schedule';
```

Add the field next to `phraseBarsElapsed`:

```ts
  /** Absolute scheduler cycle at which the current phrase began */
  private phraseStartCycle = 0;
```

Add these methods to `Engine2`:

```ts
  /** Anchor the current phrase's start to an absolute scheduler cycle. */
  beginAt(cycle: number): void {
    this.phraseStartCycle = quantizeCycle(cycle);
    this.phraseBarsElapsed = 0;
  }

  getPhraseStartCycle(): number {
    return this.phraseStartCycle;
  }

  private currentPhrase(): Phrase {
    return this.piece.sections[this.piece.currentSectionIdx].phrases[this.piece.currentPhraseIdx];
  }

  /** Pure: the (section, phrase) position that follows the given one. */
  private nextPosition(sectionIdx: number, phraseIdx: number): { sectionIdx: number; phraseIdx: number } {
    const section = this.piece.sections[sectionIdx];
    if (phraseIdx + 1 < section.phrases.length) return { sectionIdx, phraseIdx: phraseIdx + 1 };
    let next = sectionIdx + 1;
    if (next >= this.piece.sections.length) {
      // After the final section, cycle back to build; intro plays once.
      const buildIdx = this.piece.sections.findIndex(s => s.type === 'build');
      next = buildIdx >= 0 ? buildIdx : 1;
    }
    return { sectionIdx: next, phraseIdx: 0 };
  }

  private stepForward(): void {
    const n = this.nextPosition(this.piece.currentSectionIdx, this.piece.currentPhraseIdx);
    this.piece.currentSectionIdx = n.sectionIdx;
    this.piece.currentPhraseIdx = n.phraseIdx;
  }

  /**
   * Bring the engine's position in line with the scheduler's cycle clock.
   * Returns true if at least one phrase boundary was crossed.
   */
  syncToCycle(cycle: number): boolean {
    this.phraseBarsElapsed = Math.max(0, cycle - this.phraseStartCycle);
    let crossed = false;
    for (;;) {
      const bars = this.currentPhrase().bars;
      if (this.phraseBarsElapsed < bars) break;
      this.phraseStartCycle = quantizeCycle(this.phraseStartCycle + bars);
      this.phraseBarsElapsed = Math.max(0, cycle - this.phraseStartCycle);
      this.stepForward();
      crossed = true;
    }
    if (crossed) this.cachedPattern = null;
    return crossed;
  }

  /** Current + next phrase as one Strudel program anchored at phraseStartCycle. */
  getScheduledCode(): string {
    const { currentSectionIdx: s, currentPhraseIdx: p } = this.piece;
    const n = this.nextPosition(s, p);
    return buildScheduleCode({
      cps: this.piece.tempo / 240,
      startCycle: this.phraseStartCycle,
      currentBars: this.currentPhrase().bars,
      current: this.getPattern(),
      nextBars: this.piece.sections[n.sectionIdx].phrases[n.phraseIdx].bars,
      next: this.renderAt(n.sectionIdx, n.phraseIdx),
    });
  }
```

Add `Phrase` to the type import at the top (`import type { Piece, Section, Phrase, SectionType, Motif } from './types';` already includes it).

Replace `getPattern()` with a cached wrapper plus `renderAt`:

```ts
  getPattern(): string {
    if (this.cachedPattern !== null) return this.cachedPattern;
    this.cachedPattern = this.renderAt(this.piece.currentSectionIdx, this.piece.currentPhraseIdx);
    return this.cachedPattern;
  }

  /** Render any (section, phrase) of the piece as a Strudel pattern string. Pure. */
  private renderAt(sectionIdx: number, phraseIdx: number): string {
    const section = this.piece.sections[sectionIdx];
    const phrase = section.phrases[phraseIdx];
    const fullVoicing = this.piece.voicing;
    const activeVoicing: typeof fullVoicing = {};
    for (const [role, inst] of Object.entries(fullVoicing) as [keyof typeof fullVoicing, any][]) {
      if (section.shape.activeRoles.has(role as any)) {
        activeVoicing[role] = inst;
      }
    }
    return renderPhrase(
      phrase,
      this.piece.key.root,
      this.piece.key.scaleType as any,
      activeVoicing,
      {
        sectionType: section.type,
        sectionIntensity: section.shape.intensity,
        phraseIdx,
        phrasesInSection: section.phrases.length,
        isLastPhraseInSection: phraseIdx === section.phrases.length - 1,
        arpMotif: this.arpMotif,
      },
    );
  }
```

Replace `advance`, `skipPhrase`, `skipSection`:

```ts
  advance(dtSeconds: number): boolean {
    const barDurationSec = (60 / this.piece.tempo) * 4;
    return this.syncToCycle(this.phraseStartCycle + this.phraseBarsElapsed + dtSeconds / barDurationSec);
  }

  /** Skip to the start of the next phrase. The new phrase begins at `atCycle` (default: now). */
  skipPhrase(atCycle: number = this.phraseStartCycle + this.phraseBarsElapsed): void {
    this.stepForward();
    this.beginAt(atCycle);
    this.cachedPattern = null;
  }

  /** Skip to the next section's first phrase. The new phrase begins at `atCycle` (default: now). */
  skipSection(atCycle: number = this.phraseStartCycle + this.phraseBarsElapsed): void {
    const n = this.nextPosition(this.piece.currentSectionIdx, this.currentSectionLastIdx());
    this.piece.currentSectionIdx = n.sectionIdx;
    this.piece.currentPhraseIdx = 0;
    this.beginAt(atCycle);
    this.cachedPattern = null;
  }

  private currentSectionLastIdx(): number {
    return this.piece.sections[this.piece.currentSectionIdx].phrases.length - 1;
  }
```

`resetPiece()` also re-anchors: change its `this.phraseBarsElapsed = 0;` line to `this.beginAt(0);`.

- [ ] **Step 4: Run the whole suite**

Run: `npx vitest run`
Expected: all previous tests plus the 8 new ones PASS (`advance` semantics are unchanged: phrase boundaries land at multiples of 4 bars from start 0).

- [ ] **Step 5: Type-check**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 6: Commit**

```bash
git add src/engine2/engine.ts src/engine2/engine.test.ts
git commit -m "feat(engine2): cycle-clock position, scheduled code, unified phrase stepping" -m "Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>"
```

---

### Task 3: Bridge exposes the scheduler clock; runtime uses it

**Files:**
- Modify: `src/strudel/bridge.ts`
- Modify: `src/engine2/runtime.ts`
- Modify: `src/main.ts` (debug handle)

**Interfaces:**
- Consumes: `Engine2.beginAt/syncToCycle/getScheduledCode/skipPhrase/skipSection`, `sanitizeCycle`.
- Produces: `nowCycle(): number` exported from `bridge.ts`.

This task has no unit test (it needs a real audio context); it is verified by ear and by console in Step 6.

- [ ] **Step 1: Keep the repl in the bridge**

In `src/strudel/bridge.ts` add `let repl: any = null;` with the other module-level lets, change

```ts
  await mod.initStrudel();
```

to

```ts
  repl = await mod.initStrudel();
```

and add below `hush()`:

```ts
/** Current scheduler position in cycles (1 cycle = 1 bar). 0 when not started. */
export function nowCycle(): number {
  return repl?.scheduler?.now?.() ?? 0;
}
```

- [ ] **Step 2: Drive the engine from the scheduler, not rAF**

In `src/engine2/runtime.ts`:

Change the imports:

```ts
import { evaluate, hush, nowCycle } from '../strudel/bridge';
import { Engine2, type EngineSnapshot } from './engine';
import { sanitizeCycle } from './schedule';
```

Replace the fields `lastTickMs` and `rafId`:

```ts
  private startedAtMs = 0;
  private timerId: ReturnType<typeof setInterval> | null = null;
```

Replace `start`, `stop`, `setMood`, `skipPhrase`, `skipSection`, `tickLoop`, `evaluateCurrentPattern`:

```ts
  async start(initialMood: Mood = 'lofi'): Promise<void> {
    if (this.playing) return;
    if (!this.engine || this.currentMood !== initialMood) {
      this.engine = new Engine2(initialMood);
      this.currentMood = initialMood;
    }
    this.playing = true;
    this.elapsed = 0;
    this.startedAtMs = performance.now();
    // Strudel's scheduler restarts its cycle counter at 0 on every start.
    this.engine.beginAt(0);
    await this.evaluateCurrentPattern();
    // A 50 ms timer, not rAF: rAF is paused in hidden tabs and the engine must
    // keep pace with the audio clock (it has a full phrase of headroom).
    this.timerId = setInterval(this.tick, 50);
  }

  stop(): void {
    if (!this.playing) return;
    this.playing = false;
    if (this.timerId !== null) {
      clearInterval(this.timerId);
      this.timerId = null;
    }
    hush();
    this.emit(true);
  }

  async setMood(mood: Mood): Promise<void> {
    if (this.currentMood === mood && this.engine) return;
    this.currentMood = mood;
    this.engine = new Engine2(mood);
    this.engine.beginAt(this.playing ? this.currentCycle() : 0);
    this.elapsed = 0;
    if (this.playing) await this.evaluateCurrentPattern();
    this.emit();
  }

  async skipPhrase(): Promise<void> {
    if (!this.engine) return;
    this.engine.skipPhrase(this.playing ? this.currentCycle() : undefined);
    if (this.playing) await this.evaluateCurrentPattern();
    this.emit(true);
  }

  async skipSection(): Promise<void> {
    if (!this.engine) return;
    this.engine.skipSection(this.playing ? this.currentCycle() : undefined);
    if (this.playing) await this.evaluateCurrentPattern();
    this.emit(true);
  }
```

```ts
  private currentCycle(): number {
    return sanitizeCycle(nowCycle(), performance.now() - this.startedAtMs);
  }

  private tick = (): void => {
    if (!this.playing || !this.engine) return;
    this.elapsed = (performance.now() - this.startedAtMs) / 1000;
    const phraseChanged = this.engine.syncToCycle(this.currentCycle());
    if (phraseChanged) {
      // The running program already contains this phrase and the next; this
      // re-evaluation only appends the phrase after that, so it is seamless.
      this.evaluateCurrentPattern().catch(err =>
        console.warn('[engine2] evaluate failed:', err),
      );
    }
    this.emit();
  };

  private async evaluateCurrentPattern(): Promise<void> {
    if (!this.engine) return;
    await evaluate(this.engine.getScheduledCode());
  }
```

Delete the old `tickLoop`, the old `evaluateCurrentPattern`, and the `lastTickMs`/`rafId` fields and their uses. In the file header comment replace "ticks the engine at requestAnimationFrame cadence" with "syncs the engine to Strudel's scheduler clock".

- [ ] **Step 3: Expose a debug handle**

In `src/main.ts` append:

```ts
import { nowCycle } from './strudel/bridge';
(window as any).thang = { runtime, nowCycle };
```

- [ ] **Step 4: Type-check and run tests**

Run: `npx tsc --noEmit && npx vitest run`
Expected: no type errors, all tests PASS.

- [ ] **Step 5: Run the app**

Run: `npm run dev` (leave running; it prints a local URL). Open it in a browser and press play on the default mood.

- [ ] **Step 6: Verify sync**

In the browser console run:

```js
setInterval(() => console.log(thang.nowCycle().toFixed(2), thang.runtime.snapshot()?.phraseIndex), 2000)
```

Expected: `nowCycle` grows by about `tempo/240*2` per line (for example ~0.35 at 84 BPM); the phrase index advances when `nowCycle` passes a multiple of 4 (first phrase boundary at 4.00). Listen for: no audible restart or gap at phrase boundaries; pressing skip-phrase changes material immediately and keeps steady time; switching mood mid-play switches tempo cleanly; Stop then Play starts again from the intro with no stale chord from the previous run. If any of these fail, stop and debug with superpowers:systematic-debugging before continuing.

- [ ] **Step 7: Commit**

```bash
git add src/strudel/bridge.ts src/engine2/runtime.ts src/main.ts
git commit -m "feat: lock engine to Strudel scheduler clock with two-phrase lookahead" -m "Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>"
```

---

### Task 4: Richer `Instrument` controls and per-note accents

**Files:**
- Modify: `src/engine2/types.ts` (`Instrument`)
- Modify: `src/engine2/performer.ts` (`decorate`, `renderLead`, `renderArp`)
- Create: `src/engine2/accent.ts`
- Create: `src/engine2/performer.test.ts`

**Interfaces:**
- Produces:
  - new optional `Instrument` fields: `unison`, `spread`, `detune`, `lpenv`, `lpattack`, `lpdecay`, `lpsustain`, `vib`, `vibmod`, `distort`, `phaser`, `fmDecay`, `fmEnv`, `nudge`, `accent`
  - `accentBar(stepStr: string, baseGain: number, depth: number): string` in `accent.ts`
  - `DEFAULT_ACCENT: Partial<Record<Role, number>>`

- [ ] **Step 1: Write the failing tests**

```ts
// src/engine2/performer.test.ts
import { describe, it, expect } from 'vitest';
import { accentBar } from './accent';
import { Engine2 } from './engine';
import { evalPattern, onsets } from './test-support/strudel-eval';

describe('accentBar', () => {
  const bar = 'c4 c4 c4 c4 c4 c4 c4 c4 c4 c4 c4 c4 c4 c4 c4 c4';
  it('accents the downbeat over offbeat sixteenths', () => {
    const g = accentBar(bar, 0.2, 0.5).split(' ').map(Number);
    expect(g[0]).toBeGreaterThan(g[4]);
    expect(g[4]).toBeGreaterThan(g[2]);
    expect(g[2]).toBeGreaterThan(g[1]);
  });
  it('keeps rests as rests and is flat at depth 0', () => {
    const g = accentBar('c4 ~ c4 ~', 0.2, 0).split(' ');
    expect(g[1]).toBe('~');
    expect(g[0]).toBe(g[2]);
  });
});

describe('performer output is valid Strudel', () => {
  it('evaluates for every mood and every section', async () => {
    const moods = ['plantasia','trance','ambient','lofi','disco','downtempo','avril','blockhead','flim','xtal','syro','dnb'] as const;
    for (const m of moods) {
      const e = new Engine2(m);
      for (let i = 0; i < 5; i++) {
        const p = await evalPattern(e.getPattern());
        expect(() => p.queryArc(0, 4)).not.toThrow();
        e.skipSection();
      }
    }
  });

  it('gives lead notes varying gain (velocity accents)', async () => {
    const e = new Engine2('trance');
    for (let i = 0; i < 2; i++) e.skipSection();          // peak: lead active
    const p = await evalPattern(e.getPattern());
    const gains = new Set(onsets(p, 0, 4).map((h: any) => h.value.gain?.toFixed(3)));
    expect(gains.size).toBeGreaterThan(3);
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run src/engine2/performer.test.ts`
Expected: FAIL (`./accent` not found).

- [ ] **Step 3: Extend `Instrument`**

In `src/engine2/types.ts`, add inside `interface Instrument` (before `voiceLeading`):

```ts
  /** Supersaw voice count */
  unison?: number;
  /** Stereo spread of unison voices (0-1) */
  spread?: number;
  /** Detune of unison voices */
  detune?: number;
  /** Filter envelope depth and shape (used with lpf) */
  lpenv?: number;
  lpattack?: number;
  lpdecay?: number;
  lpsustain?: number;
  /** Vibrato rate (Hz) and depth */
  vib?: number;
  vibmod?: number;
  /** Waveshaping distortion amount */
  distort?: number;
  /** Phaser depth */
  phaser?: number;
  /** FM envelope: depth and decay */
  fmEnv?: number;
  fmDecay?: number;
  /** Micro-timing in seconds (positive = late) */
  nudge?: number;
  /** Depth (0-1) of per-note velocity accents on grid-rendered roles; omit for the role default */
  accent?: number;
```

- [ ] **Step 4: Write `accent.ts`**

```ts
// src/engine2/accent.ts
import type { Role } from './types';

/** Default accent depth per role (only roles rendered on the 16-step grid use it). */
export const DEFAULT_ACCENT: Partial<Record<Role, number>> = {
  lead: 0.45,
  arp: 0.55,
};

function stepWeight(i: number): number {
  if (i % 16 === 0) return 1;
  if (i % 4 === 0) return 0.9;
  if (i % 2 === 0) return 0.78;
  return 0.66;
}

/**
 * Turn one bar's 16-step note string into a same-shaped gain string. Rests stay
 * rests; notes get `baseGain` scaled down on weaker metric positions by `depth`.
 */
export function accentBar(stepStr: string, baseGain: number, depth: number): string {
  return stepStr
    .split(' ')
    .map((tok, i) => {
      if (tok === '~') return '~';
      return (baseGain * (1 - depth * (1 - stepWeight(i)))).toFixed(3);
    })
    .join(' ');
}
```

- [ ] **Step 5: Emit the new controls and gain patterns in `performer.ts`**

Add the import: `import { accentBar, DEFAULT_ACCENT } from './accent';`

Replace `decorate` with:

```ts
/** Decorate a note/silence pattern with instrument params. */
function decorate(pattern: string, inst: Instrument, orbit: number, gainPattern?: string): string {
  const parts: string[] = [pattern];
  parts.push(`.sound("${inst.sound}")`);
  if (inst.attack  !== undefined) parts.push(`.attack(${inst.attack})`);
  if (inst.decay   !== undefined) parts.push(`.decay(${inst.decay})`);
  if (inst.sustain !== undefined) parts.push(`.sustain(${inst.sustain})`);
  if (inst.release !== undefined) parts.push(`.release(${inst.release})`);
  if (inst.fmIndex !== undefined) parts.push(`.fm(${inst.fmIndex})`);
  if (inst.fmH     !== undefined) parts.push(`.fmh(${inst.fmH})`);
  if (inst.fmEnv   !== undefined) parts.push(`.fmenv(${inst.fmEnv})`);
  if (inst.fmDecay !== undefined) parts.push(`.fmdecay(${inst.fmDecay})`);
  if (inst.unison  !== undefined) parts.push(`.unison(${inst.unison})`);
  if (inst.spread  !== undefined) parts.push(`.spread(${inst.spread})`);
  if (inst.detune  !== undefined) parts.push(`.detune(${inst.detune})`);
  if (inst.lpf     !== undefined) parts.push(`.lpf(${Math.round(inst.lpf)})`);
  if (inst.lpenv   !== undefined) parts.push(`.lpenv(${inst.lpenv})`);
  if (inst.lpattack  !== undefined) parts.push(`.lpattack(${inst.lpattack})`);
  if (inst.lpdecay   !== undefined) parts.push(`.lpdecay(${inst.lpdecay})`);
  if (inst.lpsustain !== undefined) parts.push(`.lpsustain(${inst.lpsustain})`);
  if (inst.vib     !== undefined) parts.push(`.vib(${inst.vib})`);
  if (inst.vibmod  !== undefined) parts.push(`.vibmod(${inst.vibmod})`);
  if (inst.distort !== undefined) parts.push(`.distort(${inst.distort})`);
  if (inst.phaser  !== undefined) parts.push(`.phaser(${inst.phaser})`);
  if (inst.room    !== undefined) parts.push(`.room(${inst.room.toFixed(3)})`);
  if (inst.delay   !== undefined) parts.push(`.delay(${inst.delay.toFixed(3)})`);
  parts.push(gainPattern !== undefined ? `.gain(${gainPattern})` : `.gain(${inst.gain.toFixed(3)})`);
  if (inst.pan     !== undefined) parts.push(`.pan(${inst.pan})`);
  if (inst.nudge   !== undefined) parts.push(`.nudge(${inst.nudge})`);
  parts.push(`.orbit(${orbit})`);
  return parts.join('\n  ');
}
```

In `renderLead`, replace the loop and return so they build a parallel gain string:

```ts
  const accentDepth = inst.accent ?? DEFAULT_ACCENT.lead ?? 0;
  const gainBars: string[] = [];
  let anchorPitch: Pitch | null = null;
  for (let bar = 0; bar < phrase.bars; bar++) {
    if (phrase.motifSlots[bar]) {
      const chordIdx = Math.floor(bar / phrase.barsPerChord);
      const degree = phrase.chordDegrees[chordIdx % phrase.chordDegrees.length];
      const quality = phrase.chordQualities[chordIdx % phrase.chordQualities.length];
      const chordRoot = scaleNotes[degree % scaleNotes.length];
      const { stepStr, lastPitch } = motifToBar(
        phrase.motif, chordRoot, quality, baseOct, anchorPitch,
      );
      bars.push(`[${stepStr}]`);
      gainBars.push(`[${accentBar(stepStr, dynInst.gain, accentDepth)}]`);
      if (lastPitch !== null) anchorPitch = lastPitch;
    } else {
      bars.push(`[${restBar}]`);
      gainBars.push(`[${restBar}]`);
    }
  }
  return decorate(
    `note("${bars.join(' ')}").slow(${phrase.bars})`,
    dynInst, orbit,
    `"${gainBars.join(' ')}".slow(${phrase.bars})`,
  );
```

(the existing `let anchorPitch` and `const bars` declarations above the loop stay; remove the duplicate `let anchorPitch` line if the compiler reports a redeclaration.)

In `renderArp` do the same with `DEFAULT_ACCENT.arp`:

```ts
  const accentDepth = inst.accent ?? DEFAULT_ACCENT.arp ?? 0;
  const bars: string[] = [];
  const gainBars: string[] = [];
  let anchorPitch: Pitch | null = null;
  for (let bar = 0; bar < phrase.bars; bar++) {
    const chordIdx = Math.floor(bar / phrase.barsPerChord);
    const degree = phrase.chordDegrees[chordIdx % phrase.chordDegrees.length];
    const quality = phrase.chordQualities[chordIdx % phrase.chordQualities.length];
    const chordRoot = scaleNotes[degree % scaleNotes.length];
    const { stepStr, lastPitch } = motifToBar(arpMotif, chordRoot, quality, baseOct, anchorPitch);
    bars.push(`[${stepStr}]`);
    gainBars.push(`[${accentBar(stepStr, dynInst.gain, accentDepth)}]`);
    if (lastPitch !== null) anchorPitch = lastPitch;
  }
  return decorate(
    `note("${bars.join(' ')}").slow(${phrase.bars})`,
    dynInst, orbit,
    `"${gainBars.join(' ')}".slow(${phrase.bars})`,
  );
```

- [ ] **Step 6: Run tests**

Run: `npx vitest run && npx tsc --noEmit`
Expected: all PASS. If `evaluates for every mood and every section` fails with an unknown-function error for one of the new controls (for example `lpattack is not a function`), look the name up with `grep -n "registerControl" node_modules/@strudel/core/controls.mjs | grep -i <name>` and use the alias Strudel actually registers, in both `decorate` and this task's test.

- [ ] **Step 7: Commit**

```bash
git add src/engine2/types.ts src/engine2/performer.ts src/engine2/accent.ts src/engine2/performer.test.ts
git commit -m "feat(performer): synth controls and per-note velocity accents" -m "Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>"
```

---

### Task 5: Native synth presets and re-voiced moods

**Files:**
- Create: `src/engine2/voices.ts`
- Modify: `src/engine2/trance.ts`, `dnb.ts`, `syro.ts`, `disco.ts`, `plantasia.ts`, `downtempo.ts`, `ambient.ts`, `flim.ts`, `xtal.ts`
- Modify: `src/engine2/engine.test.ts` (only expectations that name replaced sounds)
- Modify: `src/engine2/performer.test.ts` (add one test)

**Interfaces:**
- Consumes: new `Instrument` fields from Task 4.
- Produces: `PRESET` in `voices.ts`: `Record<'superPad'|'warmPad'|'sawLead'|'pluckArp'|'fmBell'|'subBass'|'reeseBass'|'rollingBass'|'fmBass', Partial<Instrument>>`. A mood adopts a preset by replacing its `sound: '...'` line with `...PRESET.<name>,`; the literal's own later keys (`gain`, `attack`, `lpf`, `pan`, `octaveOffset`, `room`, ...) override the preset, so existing balance and register are preserved.

- [ ] **Step 1: Write the failing test**

Append to `src/engine2/performer.test.ts`:

```ts
describe('native synth voicing', () => {
  it('trance uses native synths for its synth roles', () => {
    const e = new Engine2('trance');
    for (let i = 0; i < 2; i++) e.skipSection();          // peak
    const p = e.getPattern();
    expect(p).toMatch(/\.sound\("supersaw"\)/);
    expect(p).toMatch(/\.unison\(/);
    expect(p).not.toMatch(/gm_lead_2_sawtooth|gm_synth_bass_1|gm_pad_sweep|gm_lead_4_chiff/);
  });

  it('acoustic moods keep their soundfonts', () => {
    for (const m of ['lofi', 'avril', 'blockhead'] as const) {
      const e = new Engine2(m);
      e.skipSection();
      expect(e.getPattern()).toMatch(/gm_/);
    }
  });
});
```

- [ ] **Step 2: Run to verify failure**

Run: `npx vitest run src/engine2/performer.test.ts -t "native synth"`
Expected: FAIL on the trance test (still GM names).

- [ ] **Step 3: Create the presets**

```ts
// src/engine2/voices.ts
/**
 * Native Strudel synth presets. A preset is a Partial<Instrument>: spread it
 * at the top of an Instrument literal and keep the literal's own keys (gain,
 * pan, octaveOffset, room, ...) after it so they override the preset.
 *
 * Starting values are deliberately conservative; final levels are set by ear
 * per mood in the gain-staging pass (see the plan, Task 9).
 */
import type { Instrument } from './types';

export const PRESET = {
  /** Wide detuned saw pad with a slow filter bloom */
  superPad: {
    sound: 'supersaw', unison: 5, spread: 0.8, detune: 0.25,
    lpf: 1600, lpenv: 2.5, lpattack: 0.9, lpdecay: 1.5, lpsustain: 0.5,
  },
  /** Darker, narrower pad */
  warmPad: {
    sound: 'supersaw', unison: 3, spread: 0.5, detune: 0.15,
    lpf: 1100, lpenv: 1.5, lpattack: 0.6, lpdecay: 1.2, lpsustain: 0.6,
    vib: 4, vibmod: 0.08,
  },
  /** Mono-ish saw lead with filter pluck and gentle vibrato */
  sawLead: {
    sound: 'sawtooth', lpf: 3500, lpenv: 3, lpattack: 0.005, lpdecay: 0.3, lpsustain: 0.2,
    vib: 5, vibmod: 0.12, distort: 0.1,
  },
  /** Short saw pluck for arpeggios */
  pluckArp: {
    sound: 'sawtooth', attack: 0.003, decay: 0.16, sustain: 0, release: 0.08,
    lpf: 2600, lpenv: 4, lpattack: 0.001, lpdecay: 0.14, lpsustain: 0,
  },
  /** FM bell / glass */
  fmBell: {
    sound: 'sine', fmIndex: 4, fmH: 3.5, fmEnv: 3, fmDecay: 0.6,
  },
  /** Sine sub with a touch of saturation so it survives small speakers */
  subBass: {
    sound: 'sine', distort: 0.15,
  },
  /** Detuned mono saw bass (liquid dnb reese) */
  reeseBass: {
    sound: 'supersaw', unison: 3, spread: 0, detune: 0.4,
    lpf: 500, lpenv: 2, lpattack: 0.01, lpdecay: 0.4, lpsustain: 0.5, distort: 0.2,
  },
  /** Plucky rolling saw bass (trance) */
  rollingBass: {
    sound: 'sawtooth', attack: 0.003, decay: 0.12, sustain: 0.4, release: 0.05,
    lpf: 420, lpenv: 3, lpattack: 0.003, lpdecay: 0.12, lpsustain: 0.15,
  },
  /** FM bass (syro) */
  fmBass: {
    sound: 'sine', fmIndex: 2.5, fmH: 1, fmEnv: 2, fmDecay: 0.3, distort: 0.1,
  },
} satisfies Record<string, Partial<Instrument>>;
```

- [ ] **Step 4: Re-voice the moods**

In each mood file add `import { PRESET } from './voices';`, then replace the named `sound: '...'` line inside that role's Instrument literal with `...PRESET.<name>,`. Leave every other key in the literal untouched.

| File | Role | Old sound | Replace with |
|---|---|---|---|
| `trance.ts` | bass | `gm_synth_bass_1` | `...PRESET.rollingBass,` |
| `trance.ts` | chord | `gm_string_ensemble_1` | `...PRESET.superPad,` (keep `voiceLeading: 'rooted'` if present) |
| `trance.ts` | lead | `gm_lead_2_sawtooth` | `...PRESET.sawLead,` |
| `trance.ts` | color | `gm_pad_sweep` | `...PRESET.superPad,` |
| `trance.ts` | arp | `gm_lead_4_chiff` | `...PRESET.pluckArp,` |
| `dnb.ts` | bass | `gm_synth_bass_2` | `...PRESET.reeseBass,` |
| `dnb.ts` | chord | `gm_pad_halo` | `...PRESET.superPad,` |
| `syro.ts` | bass | `gm_synth_bass_2` | `...PRESET.fmBass,` |
| `syro.ts` | lead | `gm_lead_7_fifths` | `...PRESET.sawLead,` |
| `syro.ts` | color | `gm_tinkle_bell` | `...PRESET.fmBell,` |
| `disco.ts` | arp | `gm_lead_5_charang` | `...PRESET.pluckArp,` |
| `plantasia.ts` | chord | `gm_pad_warm` | `...PRESET.warmPad,` |
| `downtempo.ts` | bass | `gm_synth_bass_2` | `...PRESET.subBass,` |
| `downtempo.ts` | chord | `gm_pad_warm` | `...PRESET.warmPad,` |
| `downtempo.ts` | color | `gm_pad_metallic` | `...PRESET.fmBell,` |
| `ambient.ts` | chord | `gm_pad_halo` | `...PRESET.superPad,` |
| `ambient.ts` | color | `gm_fx_crystal` | `...PRESET.fmBell,` |
| `flim.ts` | chord | `gm_pad_new_age` | `...PRESET.warmPad,` |
| `xtal.ts` | chord | `gm_pad_polysynth` | `...PRESET.superPad,` |
| `xtal.ts` | lead | `gm_synth_strings_1` | `...PRESET.sawLead,` |

`lofi`, `avril` and `blockhead` keep their acoustic soundfonts. The same sound name can appear in more than one role; edit only the role named in the table. Mood files that already pass an attack/lpf tuned for soundfonts keep it, as intended.

- [ ] **Step 5: Fix stale test expectations**

Run: `npx vitest run`
Any failure in `engine.test.ts` whose regex names a replaced sound (known: the DnB test expects `gm_synth_bass_2`, and possibly others expecting pads or leads from the table) must be updated to the new sound. For each such assertion, use `supersaw|sawtooth|sine` (whichever the new preset uses) and do not weaken the structural assertions around it (kick/snare positions, tempo range, scale type).

Run again: `npx vitest run && npx tsc --noEmit`
Expected: all PASS.

- [ ] **Step 6: Listen pass on the synth moods**

Run `npm run dev`, then for each of trance, dnb, syro, downtempo, ambient, xtal, plantasia, flim, disco: play it, skip to a section where the re-voiced role is active, and adjust that role's `gain` (and `lpf` if harsh) in the mood file until nothing clips and the balance matches the acoustic moods. Native supersaw is much louder than a soundfont at the same `gain`; expect to lower it (0.06-0.14 is typical). Record final values by editing the files; no other bookkeeping.

- [ ] **Step 7: Commit**

```bash
git add src/engine2
git commit -m "feat(engine2): native synth presets for synth-style roles" -m "Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>"
```

---

### Task 6: Swing per mood

**Files:**
- Modify: `src/engine2/types.ts` (`Piece`)
- Modify: `src/engine2/mood-composer.ts`
- Modify: `src/engine2/engine.ts` (`buildPiece`, `renderAt`)
- Modify: `src/engine2/performer.ts` (`PerformerContext`, `renderPhrase`)
- Modify: `lofi.ts`, `downtempo.ts`, `blockhead.ts`, `flim.ts`, `disco.ts`, `xtal.ts`
- Modify: `src/engine2/performer.test.ts`

**Interfaces:**
- Produces:
  - `interface Swing { amount: number; slicesPerBar: number }` in `types.ts` (`slicesPerBar = 4` swings eighth notes, `8` swings sixteenths; `amount` is the fraction of a slice the offbeat is delayed, `1/6` is a full triplet feel)
  - `MoodComposer.swing?(): Swing | null`
  - `Piece.swing?: Swing`
  - `PerformerContext.swing?: Swing`; `renderPhrase` appends `.swingBy(amount, slicesPerBar)` to the whole stack when set

- [ ] **Step 1: Write the failing tests**

Append to `src/engine2/performer.test.ts`:

```ts
describe('swing', () => {
  it('lofi applies swing to the whole stack', () => {
    const e = new Engine2('lofi');
    e.skipSection(); e.skipSection();
    expect(e.getPattern()).toMatch(/\)\.swingBy\(0\.12, 4\)\s*$/);
  });

  it('trance is straight', () => {
    const e = new Engine2('trance');
    e.skipSection(); e.skipSection();
    expect(e.getPattern()).not.toMatch(/swingBy/);
  });

  it('swung output still evaluates and moves offbeat onsets later', async () => {
    const e = new Engine2('lofi');
    e.skipSection(); e.skipSection();
    const p = await evalPattern(e.getPattern());
    const begins = onsets(p, 0, 1).map((h: any) => h.begin);
    // an unswung 16-step grid only has onsets on multiples of 1/16
    expect(begins.some((b: number) => Math.abs(b * 16 - Math.round(b * 16)) > 1e-6)).toBe(true);
  });
});
```

- [ ] **Step 2: Run to verify failure**

Run: `npx vitest run src/engine2/performer.test.ts -t swing`
Expected: FAIL.

- [ ] **Step 3: Implement**

`src/engine2/types.ts`:

```ts
/** Swing feel: `slicesPerBar` 4 swings eighth notes, 8 swings sixteenths. */
export interface Swing {
  amount: number;
  slicesPerBar: number;
}
```

and add `swing?: Swing;` to `Piece`.

`src/engine2/mood-composer.ts` (import `Swing`): add to `MoodComposer`

```ts
  /** Optional swing feel for the whole piece; omit or return null for straight time. */
  swing?(): Swing | null;
```

`src/engine2/engine.ts` `buildPiece`: add `swing: composer.swing?.() ?? undefined,` to the returned object. In `renderAt` add `swing: this.piece.swing,` to the context object.

`src/engine2/performer.ts`: add `swing?: Swing;` (import the type) to `PerformerContext`; replace the tail of `renderPhrase`:

```ts
  if (layers.length === 0) return 'silence';
  const body = layers.length === 1 ? layers[0] : `stack(\n${layers.join(',\n')}\n)`;
  return ctx.swing ? `${body}.swingBy(${ctx.swing.amount}, ${ctx.swing.slicesPerBar})` : body;
```

Each mood class gets a method (import `Swing` from `./types` when needed). Values:

| File | `swing()` returns |
|---|---|
| `lofi.ts` | `{ amount: 0.12, slicesPerBar: 4 }` |
| `downtempo.ts` | `{ amount: 0.1, slicesPerBar: 4 }` |
| `blockhead.ts` | `{ amount: 0.15, slicesPerBar: 4 }` |
| `flim.ts` | `{ amount: 0.08, slicesPerBar: 4 }` |
| `disco.ts` | `{ amount: 0.06, slicesPerBar: 8 }` |
| `xtal.ts` | `{ amount: 0.05, slicesPerBar: 8 }` |

Example for `lofi.ts`:

```ts
  swing(): Swing | null {
    return { amount: 0.12, slicesPerBar: 4 };
  }
```

- [ ] **Step 4: Run tests**

Run: `npx vitest run && npx tsc --noEmit`
Expected: all PASS. If the `swing` evaluate test fails because onsets stay on the grid, `swingBy` is not moving the events: confirm with `grep -n "swingBy" node_modules/@strudel/core/pattern.mjs` and check its argument order.

- [ ] **Step 5: Commit**

```bash
git add src/engine2
git commit -m "feat(engine2): per-mood swing" -m "Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>"
```

---

### Task 7: Shared space, tempo-synced delay, kick ducking

**Files:**
- Modify: `src/engine2/types.ts` (`Instrument`: `duck`)
- Modify: `src/engine2/performer.ts`
- Modify: `src/engine2/performer.test.ts`

**Interfaces:**
- Produces:
  - `export const ORBIT_SPACE = 1`, `export const ORBIT_DRUMS = 2` from `performer.ts`
  - `Instrument.duck?: number` (depth 0-1, drums only): kicks with `duck` set duck orbit `ORBIT_SPACE`
  - every pitched voice renders on `ORBIT_SPACE`; every drum voice on `ORBIT_DRUMS`; any voice with `room` also gets `.roomsize(3)`; any voice with `delay` also gets `.delaysync(0.1875).delayfeedback(0.38)` (a dotted eighth at any tempo)

- [ ] **Step 1: Write the failing tests**

```ts
describe('shared bus', () => {
  it('all pitched voices share orbit 1 and drums use orbit 2', () => {
    const e = new Engine2('trance');
    for (let i = 0; i < 2; i++) e.skipSection();
    const p = e.getPattern();
    const orbits = [...p.matchAll(/\.orbit\((\d+)\)/g)].map(m => Number(m[1]));
    expect(new Set(orbits)).toEqual(new Set([1, 2]));
    expect(p).toMatch(/sound\("bd[^"]*"\)[\s\S]*?\.orbit\(2\)/);
  });

  it('delays are tempo-synced', () => {
    const e = new Engine2('dnb');
    for (let i = 0; i < 2; i++) e.skipSection();
    const p = e.getPattern();
    if (/\.delay\(/.test(p)) expect(p).toMatch(/\.delaysync\(0\.1875\)/);
    expect(p).toMatch(/\.roomsize\(3\)/);
  });
});
```

(The `duck` assertion is added in Task 8 when the moods gain `duck`.)

- [ ] **Step 2: Run to verify failure**

Run: `npx vitest run src/engine2/performer.test.ts -t "shared bus"`
Expected: FAIL (orbits are 1..N).

- [ ] **Step 3: Implement**

In `types.ts` add to `Instrument`:

```ts
  /** Drums only: depth (0-1) to duck the shared pitched-voice orbit on every hit (sidechain feel) */
  duck?: number;
  /** Drum-machine bank, e.g. 'RolandTR909' (drums only) */
  bank?: string;
```

In `performer.ts` add near the top:

```ts
/** Shared effects orbits: one reverb/delay for all pitched voices, dry-ish drums. */
export const ORBIT_SPACE = 1;
export const ORBIT_DRUMS = 2;
```

In `decorate`, replace the `room` and `delay` lines with:

```ts
  if (inst.room    !== undefined) parts.push(`.room(${inst.room.toFixed(3)})`, `.roomsize(3)`);
  if (inst.delay   !== undefined) parts.push(`.delay(${inst.delay.toFixed(3)})`, `.delaysync(0.1875)`, `.delayfeedback(0.38)`);
```

In `decorateDrum`, after the `.room(...)` line add the bank and duck handling, and change the orbit:

```ts
  if (inst.bank !== undefined) parts.push(`.bank("${inst.bank}")`);
  if (inst.duck !== undefined) parts.push(`.duckorbit(${ORBIT_SPACE})`, `.duckattack(0.12)`, `.duckdepth(${inst.duck})`);
  if (inst.nudge !== undefined) parts.push(`.nudge(${inst.nudge})`);
```

(place these before the `.gain(...)` line) and make the orbit line use the `orbit` argument as before. In `renderPulse` replace `layers.push(decorateDrum(fullPattern, dynInst, orbit++, bars));` with `layers.push(decorateDrum(fullPattern, dynInst, ORBIT_DRUMS, bars));` and delete the now-unused `orbit` bookkeeping there: `renderPulse` no longer needs `orbitStart` (remove the parameter and its call-site argument, and return `{ code }`). In `renderPhrase` replace every `orbit++` passed to a pitched renderer with `ORBIT_SPACE`, remove `let orbit = 1;` and the `orbit += orbitsUsed` line.

- [ ] **Step 4: Run tests**

Run: `npx vitest run && npx tsc --noEmit`
Expected: all PASS.

- [ ] **Step 5: Commit**

```bash
git add src/engine2
git commit -m "feat(performer): shared reverb/delay orbits, tempo-synced delay" -m "Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>"
```

---

### Task 8: Drum-machine kits, drum feel, master limiter

**Files:**
- Modify: `src/strudel/bridge.ts` (load banks, limiter)
- Modify: `trance.ts`, `dnb.ts`, `disco.ts`, `syro.ts`, `downtempo.ts`, `lofi.ts`, `blockhead.ts`, `xtal.ts` (drum voicings)
- Create: `scripts/check-drum-banks.mjs`
- Modify: `src/engine2/performer.test.ts`

**Interfaces:**
- Consumes: `Instrument.bank`, `Instrument.duck`, `Instrument.nudge` (Tasks 4 and 7).
- Produces: `installMasterLimiter(): void` in `bridge.ts`, called once after init.

- [ ] **Step 1: Choose banks and verify every sample name exists**

Planned kit per mood (kick/snare/hat/perc names are the existing sample names):

| Mood | Bank | Kick `duck` | Snare `nudge` | Hat `nudge` |
|---|---|---|---|---|
| trance | `RolandTR909` | 0.55 | - | - |
| dnb | `RolandTR909` | 0.3 | - | - |
| disco | `LinnDrum` | 0.4 | - | - |
| syro | `RolandTR808` | - | - | - |
| downtempo | `RolandTR808` | - | 0.012 | -0.004 |
| lofi | `AkaiMPC60` | - | 0.014 | -0.004 |
| blockhead | `AkaiMPC60` | - | 0.012 | -0.003 |
| xtal | `RolandTR707` | - | - | - |

Create `scripts/check-drum-banks.mjs`:

```js
// Verifies every (bank, sample) the moods use exists in the drum-machine index.
const url = 'https://raw.githubusercontent.com/felixroos/dough-samples/main/tidal-drum-machines.json';
const index = await (await fetch(url)).json();
const plan = {
  RolandTR909: ['bd', 'sd', 'hh', 'oh', 'cp', 'cr'],
  LinnDrum: ['bd', 'sd', 'hh', 'oh'],
  RolandTR808: ['bd', 'sd', 'hh', 'cp'],
  AkaiMPC60: ['bd', 'sd', 'hh', 'rim'],
  RolandTR707: ['bd', 'sd', 'hh'],
};
let bad = 0;
for (const [bank, names] of Object.entries(plan)) {
  for (const n of names) {
    if (!index[`${bank}_${n}`]) { console.log(`MISSING ${bank}_${n}`); bad++; }
  }
}
console.log(bad ? `${bad} missing` : 'all present');
process.exit(bad ? 1 : 0);
```

Run: `node scripts/check-drum-banks.mjs`
Expected: `all present`. For each `MISSING` line, either change that mood's bank in the table above to one where the name exists or drop `bank` for that single voice (it then falls back to the dirt sample). A missing bank sample plays silence, so do not skip this.

- [ ] **Step 2: Write the failing test**

```ts
describe('drum kits', () => {
  it('trance uses the TR-909 bank and ducks the pitched bus on the kick', () => {
    const e = new Engine2('trance');
    for (let i = 0; i < 2; i++) e.skipSection();
    const p = e.getPattern();
    expect(p).toMatch(/\.bank\("RolandTR909"\)/);
    expect(p).toMatch(/\.duckorbit\(1\)/);
    expect(p).toMatch(/\.duckdepth\(0\.55\)/);
  });

  it('lofi snare is nudged late', () => {
    const e = new Engine2('lofi');
    for (let i = 0; i < 2; i++) e.skipSection();
    expect(e.getPattern()).toMatch(/\.nudge\(0\.014\)/);
  });
});
```

- [ ] **Step 3: Run to verify failure**

Run: `npx vitest run src/engine2/performer.test.ts -t "drum kits"`
Expected: FAIL.

- [ ] **Step 4: Edit the drum voicings**

In each mood's `pickVoicing()` pulse literal, for every drum voice that has `sound: '<name>',` add keys right after it from the table. For example in `trance.ts`:

```ts
        kick: {
          sound: 'bd',
          bank: 'RolandTR909',
          duck: 0.55,
          ...existing keys
        },
        snare: {
          sound: 'sd',
          bank: 'RolandTR909',
          ...existing keys
        },
```

Apply `bank` to every drum voice of the mood (kick, snare, hat, perc), `duck` to the kick only, and `nudge` to snare and hat only where the table lists one.

- [ ] **Step 5: Load the banks and add the master limiter**

In `src/strudel/bridge.ts`, after the dirt-samples load add:

```ts
  await mod.samples('https://raw.githubusercontent.com/felixroos/dough-samples/main/tidal-drum-machines.json');
  installMasterLimiter(mod, getAudioContext);
```

and add:

```ts
/**
 * Put a gentle limiter between superdough's master gain and the speakers so
 * dense sections (supersaw stacks, kick+bass) cannot clip.
 */
function installMasterLimiter(mod: any, getCtx: () => AudioContext): void {
  try {
    const controller = mod.getSuperdoughAudioController();
    const gain: GainNode = controller.output.destinationGain;
    const ctx = getCtx();
    const limiter = new DynamicsCompressorNode(ctx, {
      threshold: -6, knee: 6, ratio: 12, attack: 0.003, release: 0.12,
    });
    gain.disconnect();
    gain.connect(limiter);
    limiter.connect(ctx.destination);
  } catch (err) {
    console.warn('[bridge] master limiter not installed:', err);
  }
}
```

- [ ] **Step 6: Run tests and type-check**

Run: `npx vitest run && npx tsc --noEmit`
Expected: all PASS. If `getSuperdoughAudioController` is not exported by `@strudel/web`, import it from `superdough` instead (`const sd = await import('superdough')`) and pass that module as `mod`; vite already dedupes `superdough`.

- [ ] **Step 7: Listen pass**

Run `npm run dev`. Check in the browser: each mood's drums play (no silent voice); trance/dnb/disco pump audibly with the kick; lofi and downtempo feel laid back; nothing clips at peak sections (limiter engaged, no crackle). Check the console shows no `[bridge] master limiter not installed` warning and no failed sample loads. Adjust `duck` depths and kit choices by ear.

- [ ] **Step 8: Commit**

```bash
git add src scripts/check-drum-banks.mjs
git commit -m "feat: drum-machine kits, kick ducking, drum nudge, master limiter" -m "Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>"
```

---

### Task 9: Final verification and spec sync

**Files:**
- Modify: `docs/superpowers/specs/2026-09-30-audio-rework-design.md`

- [ ] **Step 1: Full checks**

Run: `npx vitest run && npx tsc --noEmit && npm run build`
Expected: tests PASS, no type errors, build completes (it writes to `docs/`; this is the deployed bundle directory, so review the diff with `git status` before committing it, or restore it with `git checkout docs/assets docs/index.html` if you did not intend to publish).

- [ ] **Step 2: Listening checklist**

With `npm run dev`, for every mood play through intro, build, peak, breakdown and groove (use skip-section) and confirm: no gaps or restarts at phrase boundaries, time feels steady across a full loop, levels are even between sections, no clipping. Leave one mood playing for ten minutes in a background tab, then return: audio must not have looped a single phrase (the engine keeps pace via the 50 ms timer).

- [ ] **Step 3: Sync the spec with what was built**

Edit the spec: in "Clock sync" replace "Skip and mood-change actions take effect at the next bar line" with "Skip and mood-change actions re-anchor the new phrase at the current cycle immediately"; in "Feel and master bus" replace the compressor sentence with "A limiter is inserted after superdough's master gain in `bridge.ts`", and replace the shared-sends bullet with "All pitched voices share orbit 1 (reverb size 3, delay synced to a dotted eighth); drums use orbit 2".

- [ ] **Step 4: Commit**

```bash
git add docs/superpowers/specs docs/superpowers/plans
git commit -m "docs: sync audio rework spec with implementation" -m "Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>"
```

---

## Self-Review

- **Spec coverage:** clock sync (Tasks 1-3), voices (Tasks 4-5), velocity and swing (Tasks 4, 6), nudge (Task 8), shared reverb/delay (Task 7), limiter (Task 8), ducking (Tasks 7-8), drum banks (Task 8), tests (every task). Theory fixes and visuals are explicitly out of scope per the spec.
- **Placeholders:** none; every code step shows the code. Mood re-voicing is given as an exact table of file, role, old sound and replacement.
- **Type consistency:** `beginAt`/`syncToCycle`/`getScheduledCode`/`skipPhrase(atCycle?)`/`skipSection(atCycle?)` (Task 2) match their use in `runtime.ts` (Task 3). `buildScheduleCode` fields (`currentBars`, `current`, `nextBars`, `next`) match between Tasks 1 and 2. `Instrument.duck`/`bank` are declared in Task 7 and used in Task 8; `nudge` is declared in Task 4 and used in Tasks 4 and 8. `Swing` is defined in Task 6 and consumed only there.
- **Review Focus:** hidden-tab jumps, restart, stale clock, tempo change on mood switch and empty sections each have a test in Tasks 1 or 2.
- **Known soft spots flagged in-task:** exact Strudel control names (Task 4 Step 6), bank sample names (Task 8 Step 1), limiter export path (Task 8 Step 6), and gain staging by ear (Tasks 5 and 8).
