// A tap on the app's stereo master, with no output back into the signal path.
// The page supplies a small pool of transferable blocks. If it stops reading,
// let the performance carry on without accumulating audio or messages.
class RecentMixProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this.free = [];
    this.offset = 0;
    this.frames = 0;
    this.port.onmessage = event => this.free.push(event.data);
  }

  process(inputs) {
    const [left, right = left] = inputs[0];
    if (!left) {
      this.offset = 0;
      this.frames = 0;
      return true;
    }
    let i = 0;
    while (i < left.length && this.free.length) {
      const block = this.free[0];
      const frames = block.length / 2;
      const count = Math.min(left.length - i, frames - this.offset);
      if (i === 0 && count === left.length) {
        block.set(left, this.offset);
        block.set(right, frames + this.offset);
      } else {
        block.set(left.subarray(i, i + count), this.offset);
        block.set(right.subarray(i, i + count), frames + this.offset);
      }
      i += count;
      this.offset += count;
      if (this.offset === frames) {
        this.offset = 0;
        this.free.shift();
        this.port.postMessage({ block, end: this.frames + i }, [block.buffer]);
      }
    }
    // Count the actual input frames, including any we could not store.
    // The global currentFrame can repeat and catch up on consecutive calls
    // even when every input block arrived, causing false discontinuities.
    this.frames += left.length;
    return true;
  }
}

registerProcessor('thang-recent', RecentMixProcessor);
