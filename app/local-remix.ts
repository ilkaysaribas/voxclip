const bpmByGenre: Record<string, number> = { Pop: 112, Trap: 140, Arabesk: 92, Elektronik: 126 };

function wavFromBuffer(buffer: AudioBuffer) {
  const channels = Math.min(buffer.numberOfChannels, 2);
  const length = buffer.length * channels * 2 + 44;
  const output = new ArrayBuffer(length);
  const view = new DataView(output);
  const write = (offset: number, value: string) => [...value].forEach((char, i) => view.setUint8(offset + i, char.charCodeAt(0)));
  write(0, "RIFF"); view.setUint32(4, length - 8, true); write(8, "WAVE"); write(12, "fmt ");
  view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, channels, true);
  view.setUint32(24, buffer.sampleRate, true); view.setUint32(28, buffer.sampleRate * channels * 2, true);
  view.setUint16(32, channels * 2, true); view.setUint16(34, 16, true); write(36, "data"); view.setUint32(40, length - 44, true);
  let offset = 44;
  for (let i = 0; i < buffer.length; i++) for (let channel = 0; channel < channels; channel++) {
    const sample = Math.max(-1, Math.min(1, buffer.getChannelData(channel)[i]));
    view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true); offset += 2;
  }
  return new Blob([output], { type: "audio/wav" });
}

export async function createLocalRemix(file: File, genre: string, mood: string) {
  const sourceContext = new AudioContext();
  const decoded = await sourceContext.decodeAudioData(await file.arrayBuffer());
  await sourceContext.close();
  const duration = Math.min(decoded.duration, 30);
  const sampleRate = 44100;
  const context = new OfflineAudioContext(2, Math.ceil(duration * sampleRate), sampleRate);
  const source = context.createBufferSource(); source.buffer = decoded;
  const filter = context.createBiquadFilter(); filter.type = genre === "Trap" ? "lowpass" : "peaking";
  filter.frequency.value = genre === "Arabesk" ? 1100 : 2400; filter.Q.value = 0.8; filter.gain.value = mood === "Enerjik" ? 3 : 1;
  const compressor = context.createDynamicsCompressor(); compressor.threshold.value = -18; compressor.ratio.value = 4;
  const vocalGain = context.createGain(); vocalGain.gain.value = 0.86;
  source.connect(filter).connect(compressor).connect(vocalGain).connect(context.destination); source.start(0, 0, duration);

  const bpm = bpmByGenre[genre] || 112;
  const beat = 60 / bpm;
  for (let time = 0; time < duration; time += beat / 2) {
    const kick = context.createOscillator(); const gain = context.createGain();
    kick.type = "sine"; kick.frequency.setValueAtTime(time % beat < 0.01 ? 115 : 170, time); kick.frequency.exponentialRampToValueAtTime(48, time + 0.12);
    const strength = time % beat < 0.01 ? 0.34 : 0.12; gain.gain.setValueAtTime(strength, time); gain.gain.exponentialRampToValueAtTime(0.001, time + 0.14);
    kick.connect(gain).connect(context.destination); kick.start(time); kick.stop(time + 0.15);
  }
  const rendered = await context.startRendering();
  return URL.createObjectURL(wavFromBuffer(rendered));
}
