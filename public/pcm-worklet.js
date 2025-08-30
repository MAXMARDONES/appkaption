class PCMProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this.chunkCount = 0;
    this.lastLog = 0;
  }
  
  process(inputs) {
    const input = inputs[0];
    if (!input || input.length === 0) return true;
    const channel = input[0];
    if (!channel) return true;
    
    // Check for actual audio data (not silence)
    let hasAudio = false;
    for (let i = 0; i < channel.length; i++) {
      if (Math.abs(channel[i]) > 0.01) {
        hasAudio = true;
        break;
      }
    }
    
    if (!hasAudio) return true; // Skip silent chunks
    
    const len = channel.length;
    const buffer = new ArrayBuffer(len * 2);
    const view = new DataView(buffer);
    for (let i = 0; i < len; i++) {
      let s = Math.max(-1, Math.min(1, channel[i]));
      view.setInt16(i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    }
    
    this.chunkCount++;
    
    // Log every 5 seconds to avoid spam
    if (Date.now() - this.lastLog > 5000) {
      console.log(`🎵 [WORKLET] Processing audio chunks: ${this.chunkCount} total, current size: ${len}, hasAudio: ${hasAudio}`);
      this.lastLog = Date.now();
    }
    
    this.port.postMessage(buffer, [buffer]);
    return true;
  }
}

registerProcessor('pcm-processor', PCMProcessor);


