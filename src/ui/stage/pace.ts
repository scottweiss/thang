/** Decide after so many frames, or sooner if that takes too many milliseconds. */
const WINDOW = 40;
const PATIENCE = 900;
/** A frame that takes longer than this, in milliseconds, is late. */
const SMOOTH = 22;
const STEP = 0.8;
/** The most smooth windows it takes before it tries for more detail. */
const LONGEST = 96;

/** Gives up detail before giving up smooth motion. */
export class Pace {
  /** Share of the ideal pixels per head. */
  share = 1;
  private frames = 0;
  private time = 0;
  private gap = false;
  /** The least detail there is, and how slow that was. Set for the one window
   * at full detail that shows whether giving it up has helped at all. */
  private least?: { share: number; mean: number };
  /** It has helped, and there is nothing left to give up. */
  private settled = false;
  /** Smooth windows so far, and how many it takes to try for more. */
  private calm = 0;
  private patience = 12;
  /** Frames come late, but not because of the drawing. */
  private capped = false;

  /** Report how long the last frame took. */
  tick(elapsed: number): void {
    // The page was away, or something big was loading. Twice in a row, it is
    // the machine.
    const away = elapsed > 250 && !this.gap;
    this.gap = elapsed > 250;
    if (away) return;
    this.time += elapsed;
    if (++this.frames < WINDOW && this.time < PATIENCE) return;
    const mean = this.time / this.frames;
    this.frames = this.time = 0;
    const { least } = this;
    this.least = undefined;
    if (mean <= SMOOTH) {
      this.capped = false;
      if (this.share >= 1 || ++this.calm < this.patience) return;
      // It may have been a passing hiccup. If not, wait longer the next time.
      this.share = Math.min(1, this.share / STEP);
      this.settled = false;
      this.calm = 0;
      this.patience = Math.min(LONGEST, this.patience * 2);
      return;
    }
    this.calm = 0;
    if (this.capped || this.settled) return;
    if (least) {
      // A phone that saves power shows 30 frames a second, whatever they cost.
      if (mean < least.mean * 1.08) this.capped = true;
      else {
        this.share = least.share;
        this.settled = true;
      }
    } else if (this.share > 0.5) this.share *= STEP;
    else {
      this.least = { share: this.share, mean };
      this.share = 1;
    }
  }
}
