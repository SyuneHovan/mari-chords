let ctx;

function tone(freq, start, length, type = 'sine', volume = 0.12) {
  ctx ||= new (window.AudioContext || window.webkitAudioContext)();
  const t = ctx.currentTime + start;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(volume, t + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + length + 0.05);
}

export const sounds = {
  click: () => tone(660, 0, 0.08, 'triangle', 0.06),
  right: () => { tone(523, 0, 0.15); tone(659, 0.08, 0.15); tone(784, 0.16, 0.3); },
  wrong: () => { tone(220, 0, 0.25, 'sawtooth', 0.05); tone(180, 0.1, 0.3, 'sawtooth', 0.05); },
  tick: () => tone(1200, 0, 0.04, 'square', 0.025),
  win: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, i * 0.11, 0.25, 'triangle', 0.08)),
};
