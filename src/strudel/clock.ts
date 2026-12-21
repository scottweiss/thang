/**
 * A background tab can clamp setInterval to one second, well beyond the
 * scheduler's 200 ms lookahead. A silent source ending on the Web Audio
 * clock gives us a wake-up even when no animation or page timers run.
 * Keep just one pending source, and suspend it naturally with the music.
 */
export function audioTimers(ctx: BaseAudioContext, tick: () => void) {
  let queryTime: number | undefined;
  return {
    getTime: () => queryTime ?? ctx.currentTime,
    setInterval(callback: () => void, ms: number) {
      const period = Math.min(ms / 1000, 0.05);
      let deadline = ctx.currentTime;
      let previous = deadline;
      let pulse: ConstantSourceNode;
      const queryAt = (time: number) => {
        queryTime = time;
        try { callback(); } finally { queryTime = undefined; }
      };
      const schedule = () => {
        // Stay on the same absolute grid. After an interruption start a
        // fresh interval instead of replaying a backlog of late wake-ups.
        const now = ctx.currentTime;
        deadline = deadline + period > now ? deadline + period : now + period;
        pulse = new ConstantSourceNode(ctx, { offset: 0 });
        pulse.connect(ctx.destination);
        pulse.onended = () => {
          pulse.disconnect();
          schedule();
          const now = ctx.currentTime;
          if (now - previous >= 0.1) {
            // Cyclist discards overdue queries, but sounds their notes
            // 100 ms later. After a stall, first query the recoverable
            // 75 ms of that window. Leave 25 ms for audio setup and nudge.
            queryAt(now - 0.075);
          }
          previous = now;
          // Extend Cyclist's fixed 200 ms lookahead by two ticks. Its
          // query cursor prevents duplicates and its original phase sets
          // note times. The transport below always reads real audio time.
          queryAt(now + 0.1);
          tick();
        };
        pulse.start(now);
        pulse.stop(deadline);
      };
      schedule();
      return () => {
        pulse.onended = null;
        pulse.disconnect();
        pulse.stop();
      };
    },
    clearInterval(stop: () => void) {
      stop();
    },
  };
}
