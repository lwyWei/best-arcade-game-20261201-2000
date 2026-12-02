// arcade-audio.js — every sound is synthesized with WebAudio: no audio files,
// no network. A tiny helper builds short oscillator blips with an envelope;
// each named effect is one function so the outline reads like a sound list.
export function createArcadeAudio() {
  const audio = {
    context: null,
    enabled: false,
    master: null,
  };

  // Browsers only let audio start after a user gesture; call from the first
  // keypress or click. Safe to call repeatedly.
  audio.unlock = function unlockArcadeAudio() {
    if (audio.enabled) return;
    try {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return;
      audio.context = new Ctor();
      audio.master = audio.context.createGain();
      audio.master.gain.value = 0.22;
      audio.master.connect(audio.context.destination);
      audio.enabled = true;
    } catch {
      audio.enabled = false;
    }
  };

  function blip(type, fromHz, toHz, seconds, volume, delay) {
    if (!audio.enabled || !audio.context) return;
    const t0 = audio.context.currentTime + (delay || 0);
    const osc = audio.context.createOscillator();
    const gain = audio.context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(fromHz, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, toHz), t0 + seconds);
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + seconds);
    osc.connect(gain);
    gain.connect(audio.master);
    osc.start(t0);
    osc.stop(t0 + seconds + 0.02);
  }

  function noiseBurst(seconds, volume, delay) {
    if (!audio.enabled || !audio.context) return;
    const t0 = audio.context.currentTime + (delay || 0);
    const length = Math.max(1, Math.floor(audio.context.sampleRate * seconds));
    const buffer = audio.context.createBuffer(1, length, audio.context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = audio.context.createBufferSource();
    source.buffer = buffer;
    const gain = audio.context.createGain();
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + seconds);
    const filter = audio.context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 900;
    source.connect(filter);
    filter.connect(gain);
    gain.connect(audio.master);
    source.start(t0);
  }

  audio.shoot = function shootSound() {
    blip('square', 880, 220, 0.08, 0.12, 0);
  };

  audio.explosion = function explosionSound(big) {
    noiseBurst(big ? 0.5 : 0.28, big ? 0.5 : 0.32, 0);
    blip('sine', 160, 40, big ? 0.45 : 0.25, 0.4, 0);
  };

  audio.pickup = function pickupSound(combo) {
    const base = 520 + Math.min(combo, 8) * 60;
    blip('sine', base, base * 1.5, 0.12, 0.2, 0);
    blip('sine', base * 1.5, base * 2, 0.1, 0.14, 0.05);
  };

  audio.powerup = function powerupSound() {
    blip('triangle', 330, 660, 0.14, 0.22, 0);
    blip('triangle', 660, 990, 0.14, 0.2, 0.1);
    blip('triangle', 990, 1320, 0.18, 0.18, 0.2);
  };

  audio.playerHit = function playerHitSound() {
    noiseBurst(0.4, 0.45, 0);
    blip('sawtooth', 220, 55, 0.4, 0.3, 0);
  };

  audio.waveHorn = function waveHornSound() {
    blip('triangle', 196, 196, 0.22, 0.25, 0);
    blip('triangle', 294, 294, 0.3, 0.25, 0.18);
  };

  audio.gameOver = function gameOverSound() {
    blip('triangle', 392, 392, 0.25, 0.25, 0);
    blip('triangle', 311, 311, 0.25, 0.25, 0.22);
    blip('triangle', 233, 180, 0.5, 0.25, 0.44);
  };

  audio.nearMiss = function nearMissSound() {
    blip('sine', 1200, 1800, 0.07, 0.1, 0);
  };

  return audio;
}
