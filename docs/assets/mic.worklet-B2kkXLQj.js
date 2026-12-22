/** Hands the microphone to the page in blocks of about 20 ms. Nothing is
 * kept here, and the node has no output, so a hum never reaches the mix. */
registerProcessor('thang-mic', class extends AudioWorkletProcessor {
  constructor() {
    super();
    this.block = new Float32Array(1024);
    this.filled = 0;
    this.open = true;
    this.port.onmessage = () => { this.open = false; };
  }

  process([input]) {
    const channel = input[0];
    if (!channel) return this.open;
    for (const sample of channel) {
      this.block[this.filled++] = sample;
      if (this.filled < this.block.length) continue;
      this.port.postMessage(this.block, [this.block.buffer]);
      this.block = new Float32Array(1024);
      this.filled = 0;
    }
    return this.open;
  }
});
