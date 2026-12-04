// Звуковой движок на базе Web Audio API (работает полностью офлайн без внешних файлов)

class QuizAudio {
  constructor() {
    this.ctx = null;
    this.enabled = true;
  }

  _ensureContext() {
    if (!this.enabled) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  setEnabled(value) {
    this.enabled = Boolean(value);
  }

  _playTone({ freq = 440, endFreq = null, type = "sine", duration = 0.15, gain = 0.2, delay = 0 }) {
    const ctx = this._ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }

    amp.gain.setValueAtTime(0.0001, now);
    amp.gain.exponentialRampToValueAtTime(gain, now + 0.015);
    amp.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(amp);
    amp.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  // Выбор карточки
  playCardOpen() {
    this._playTone({ freq: 523.25, endFreq: 659.25, type: "triangle", duration: 0.14, gain: 0.18 });
    this._playTone({ freq: 659.25, endFreq: 783.99, type: "triangle", duration: 0.16, gain: 0.16, delay: 0.07 });
  }

  // Тик таймера в последние 10 секунд
  playTick(urgent = false) {
    this._playTone({
      freq: urgent ? 960 : 720,
      type: "sine",
      duration: 0.06,
      gain: urgent ? 0.18 : 0.11
    });
  }

  // Время истекло! (приятный, но чёткий звонок)
  playTimeUp() {
    this._playTone({ freq: 587.33, type: "triangle", duration: 0.25, gain: 0.25, delay: 0 });
    this._playTone({ freq: 440.0, type: "triangle", duration: 0.25, gain: 0.25, delay: 0.18 });
    this._playTone({ freq: 349.23, type: "sawtooth", duration: 0.55, gain: 0.16, delay: 0.36 });
  }

  // Показ ответа по кнопке учителя
  playReveal() {
    this._playTone({ freq: 440, type: "triangle", duration: 0.15, gain: 0.16, delay: 0 });
    this._playTone({ freq: 554.37, type: "triangle", duration: 0.18, gain: 0.16, delay: 0.08 });
    this._playTone({ freq: 659.25, type: "triangle", duration: 0.24, gain: 0.18, delay: 0.16 });
  }

  // Начисление баллов команде (радостный аккорд)
  playSuccess() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this._playTone({
        freq: n,
        type: "triangle",
        duration: idx === notes.length - 1 ? 0.45 : 0.18,
        gain: 0.2,
        delay: idx * 0.08
      });
    });
  }

  // Не начислять баллы (мягкий нейтральный звук)
  playNoPoints() {
    this._playTone({ freq: 330, type: "sine", duration: 0.18, gain: 0.16, delay: 0 });
    this._playTone({ freq: 261.63, type: "sine", duration: 0.28, gain: 0.16, delay: 0.14 });
  }

  // Щелчок сектора колеса фортуны
  playWheelTick() {
    this._playTone({
      freq: 820,
      endFreq: 420,
      type: "triangle",
      duration: 0.045,
      gain: 0.15
    });
  }

  // Победные фанфары
  playVictory() {
    const melody = [
      { f: 523.25, d: 0.15, t: 0.0 },
      { f: 659.25, d: 0.15, t: 0.14 },
      { f: 783.99, d: 0.15, t: 0.28 },
      { f: 1046.5, d: 0.28, t: 0.42 },
      { f: 783.99, d: 0.14, t: 0.68 },
      { f: 1046.5, d: 0.55, t: 0.82 }
    ];
    melody.forEach((m) => {
      this._playTone({ freq: m.f, type: "triangle", duration: m.d, gain: 0.22, delay: m.t });
    });
  }
}

window.quizAudio = new QuizAudio();
