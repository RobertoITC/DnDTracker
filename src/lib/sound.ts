/**
 * Procedural sound engine for the D&D turn timer.
 * All audio is synthesized via Web Audio API — no files needed.
 */
export class SoundEngine {
	private ctx: AudioContext | null = null;
	private master: GainNode | null = null;

	private _muted   = false;
	private _playing = false;
	private _progress = 0;

	// Drone layer
	private droneGain: GainNode | null = null;
	private droneOsc1: OscillatorNode | null = null;
	private droneOsc2: OscillatorNode | null = null;
	private lfoOsc:   OscillatorNode | null = null;
	private lfoDepth: GainNode | null = null;

	// Sand-flow noise layer
	private sandSrc:  AudioBufferSourceNode | null = null;
	private sandGain: GainNode | null = null;

	// Beat sequencer
	private beatTimer: ReturnType<typeof setTimeout> | null = null;
	private beatPhase = 0; // 0=main 1=accent (double-hit in danger zone)

	// ── Init ────────────────────────────────────────────────────────
	private ensure() {
		if (this.ctx) return;
		this.ctx = new (window.AudioContext ||
			(window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
		this.master = this.ctx.createGain();
		this.master.gain.value = this._muted ? 0 : 0.82;
		this.master.connect(this.ctx.destination);
	}

	private get t() { return this.ctx!.currentTime; }

	// ── Beat interval: smooth continuous acceleration ─────────────
	private interval(p: number): number {
		if (p < 0.65) return 2400 - 1300 * (p / 0.65);          // 2.4s → 1.1s
		if (p < 0.90) return 1100 - 700  * ((p - 0.65) / 0.25); // 1.1s → 0.4s
		return 400 - 280 * Math.min((p - 0.90) / 0.10, 1);       // 0.4s → 0.12s
	}

	// ── Synthesised percussion hit ───────────────────────────────
	private kick(vel = 1.0, pitchMul = 1.0) {
		if (!this.ctx || !this.master) return;
		const t = this.t;

		// Pitched body (sine pitched down)
		const osc = this.ctx.createOscillator();
		const env = this.ctx.createGain();
		osc.type = 'sine';
		osc.frequency.setValueAtTime(130 * pitchMul, t);
		osc.frequency.exponentialRampToValueAtTime(38, t + 0.14);
		env.gain.setValueAtTime(0, t);
		env.gain.linearRampToValueAtTime(0.7 * vel, t + 0.003);
		env.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
		osc.connect(env); env.connect(this.master);
		osc.start(t); osc.stop(t + 0.28);

		// Noise click/snap
		const len = Math.floor(this.ctx.sampleRate * 0.04);
		const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
		const d   = buf.getChannelData(0);
		for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
		const ns = this.ctx.createBufferSource();
		ns.buffer = buf;
		const hpf = this.ctx.createBiquadFilter();
		hpf.type = 'highpass'; hpf.frequency.value = 1400;
		const ng = this.ctx.createGain();
		ng.gain.setValueAtTime(0.28 * vel, t);
		ng.gain.exponentialRampToValueAtTime(0.001, t + 0.038);
		ns.connect(hpf); hpf.connect(ng); ng.connect(this.master);
		ns.start(t); ns.stop(t + 0.05);
	}

	// ── Ambient drone ────────────────────────────────────────────
	private startDrone() {
		if (!this.ctx || !this.master) return;
		// Tear down any previous nodes immediately
		try { this.droneOsc1?.stop(0); } catch { /* already stopped */ }
		try { this.droneOsc2?.stop(0); } catch { /* already stopped */ }
		try { this.lfoOsc?.stop(0);    } catch { /* already stopped */ }
		this.droneOsc1 = this.droneOsc2 = this.lfoOsc = this.droneGain = null;

		const t = this.t;
		this.droneGain = this.ctx.createGain();
		this.droneGain.gain.setValueAtTime(0, t);
		this.droneGain.gain.linearRampToValueAtTime(0.05, t + 2.5);
		this.droneGain.connect(this.master);

		// Sub oscillator through lowpass
		const lp = this.ctx.createBiquadFilter();
		lp.type = 'lowpass'; lp.frequency.value = 280; lp.Q.value = 2.5;
		this.droneOsc1 = this.ctx.createOscillator();
		this.droneOsc1.type = 'sawtooth';
		this.droneOsc1.frequency.value = 55; // A1
		this.droneOsc1.connect(lp); lp.connect(this.droneGain);
		this.droneOsc1.start(t);

		// Perfect fifth (adds warmth)
		this.droneOsc2 = this.ctx.createOscillator();
		this.droneOsc2.type = 'sine';
		this.droneOsc2.frequency.value = 82.4; // E2
		this.droneOsc2.connect(this.droneGain);
		this.droneOsc2.start(t);

		// LFO tremolo
		this.lfoOsc   = this.ctx.createOscillator();
		this.lfoDepth = this.ctx.createGain();
		this.lfoOsc.frequency.value = 0.18;
		this.lfoDepth.gain.value    = 0.014;
		this.lfoOsc.connect(this.lfoDepth);
		this.lfoDepth.connect(this.droneGain.gain);
		this.lfoOsc.start(t);
	}

	private updateDrone(p: number) {
		if (!this.ctx || !this.droneGain || !this.droneOsc1 || !this.lfoOsc) return;
		const t   = this.t;
		const rmp = 2.0;
		this.droneGain.gain.linearRampToValueAtTime(
			p >= 0.9 ? 0.15 : p >= 0.65 ? 0.09 : 0.05, t + rmp);
		this.droneOsc1.frequency.linearRampToValueAtTime(55 + 22 * p, t + rmp);
		this.lfoOsc.frequency.linearRampToValueAtTime(0.18 + 3 * p, t + rmp);
	}

	private stopDrone(fadeTime = 0.9) {
		if (!this.droneGain || !this.ctx) return;
		const t = this.t;
		this.droneGain.gain.linearRampToValueAtTime(0, t + fadeTime);
		const o1 = this.droneOsc1, o2 = this.droneOsc2, lo = this.lfoOsc;
		setTimeout(() => {
			try { o1?.stop(); } catch { /* ok */ }
			try { o2?.stop(); } catch { /* ok */ }
			try { lo?.stop(); } catch { /* ok */ }
		}, (fadeTime + 0.1) * 1000);
		this.droneGain = this.droneOsc1 = this.droneOsc2 = this.lfoOsc = null;
	}

	// ── Sand-flow noise ──────────────────────────────────────────
	private startSandFlow() {
		if (!this.ctx || !this.master) return;
		try { this.sandSrc?.stop(0); } catch { /* ok */ }
		this.sandSrc = this.sandGain = null;

		const t   = this.t;
		const len = this.ctx.sampleRate * 3;
		const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
		const d   = buf.getChannelData(0);
		for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;

		this.sandSrc        = this.ctx.createBufferSource();
		this.sandSrc.buffer = buf;
		this.sandSrc.loop   = true;

		const bp = this.ctx.createBiquadFilter();
		bp.type = 'bandpass'; bp.frequency.value = 4800; bp.Q.value = 1.4;
		const hp = this.ctx.createBiquadFilter();
		hp.type = 'highpass'; hp.frequency.value = 2200;

		this.sandGain = this.ctx.createGain();
		this.sandGain.gain.setValueAtTime(0, t);
		this.sandGain.gain.linearRampToValueAtTime(0.055, t + 1.8);

		this.sandSrc.connect(bp); bp.connect(hp); hp.connect(this.sandGain);
		this.sandGain.connect(this.master);
		this.sandSrc.start(t);
	}

	private stopSandFlow() {
		if (!this.sandGain || !this.ctx) return;
		const t = this.t;
		this.sandGain.gain.linearRampToValueAtTime(0, t + 0.5);
		const ss = this.sandSrc;
		setTimeout(() => { try { ss?.stop(); } catch { /* ok */ } }, 600);
		this.sandSrc = this.sandGain = null;
	}

	// ── Beat sequencer ───────────────────────────────────────────
	private scheduleBeat() {
		if (!this._playing || !this.ctx) return;
		const p   = this._progress;
		const vel = 0.3 + 0.7 * p;

		if (p >= 0.9 && this.beatPhase === 1) {
			// Accent hit (double-hit pattern in danger zone)
			this.kick(vel * 0.5, 1.6);
			this.beatPhase = 0;
			const full = this.interval(p);
			this.beatTimer = setTimeout(() => this.scheduleBeat(), full * 0.52);
		} else {
			this.kick(vel, 1.0);
			const full = this.interval(p);
			if (p >= 0.9) {
				this.beatPhase = 1;
				this.beatTimer = setTimeout(() => this.scheduleBeat(), full * 0.48);
			} else {
				this.beatPhase = 0;
				this.beatTimer = setTimeout(() => this.scheduleBeat(), full);
			}
		}
	}

	// ── Start chime (two ascending bell tones) ───────────────────
	private chime() {
		if (!this.ctx || !this.master) return;
		const t = this.t;
		[330, 440].forEach((freq, i) => {
			const osc = this.ctx!.createOscillator();
			const g   = this.ctx!.createGain();
			osc.type  = 'sine';
			osc.frequency.value = freq;
			g.gain.setValueAtTime(0,    t + i * 0.13);
			g.gain.linearRampToValueAtTime(0.2, t + i * 0.13 + 0.01);
			g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.13 + 0.55);
			osc.connect(g); g.connect(this.master!);
			osc.start(t + i * 0.13);
			osc.stop(t + i * 0.13 + 0.65);
		});
	}

	// ── Public API ────────────────────────────────────────────────

	get muted() { return this._muted; }

	/** Call once on first Start (and after each reset). */
	start(playChime = true) {
		this.ensure();
		if (!this.ctx) return;
		if (this.ctx.state === 'suspended') this.ctx.resume();
		this._playing = true;
		if (playChime) this.chime();
		this.startDrone();
		this.startSandFlow();
		setTimeout(() => this.scheduleBeat(), 700);
	}

	/** Pause playback; preserves progress. */
	pause() {
		this._playing = false;
		if (this.beatTimer) { clearTimeout(this.beatTimer); this.beatTimer = null; }
		this.beatPhase = 0;
		this.stopDrone();
		this.stopSandFlow();
	}

	/** Call every second with current progress 0→1. */
	update(progress: number) {
		this._progress = progress;
		if (this._playing) this.updateDrone(progress);
	}

	/** Play ominous tritone sting when entering warn zone. */
	playWarnSting() {
		this.ensure();
		if (!this.ctx || !this.master) return;
		const t = this.t;
		// Tritone (the "devil's interval") — A2 + Eb3
		[110, 156].forEach((freq, i) => {
			const osc = this.ctx!.createOscillator();
			const lp  = this.ctx!.createBiquadFilter();
			const g   = this.ctx!.createGain();
			osc.type = 'sawtooth';
			lp.type  = 'lowpass'; lp.frequency.value = 900;
			osc.frequency.value = freq;
			g.gain.setValueAtTime(0,    t + i * 0.07);
			g.gain.linearRampToValueAtTime(0.22, t + i * 0.07 + 0.02);
			g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.07 + 1.1);
			osc.connect(lp); lp.connect(g); g.connect(this.master!);
			osc.start(t + i * 0.07); osc.stop(t + i * 0.07 + 1.2);
		});
	}

	/** Play dissonant ascending cluster when entering danger zone. */
	playDangerSting() {
		this.ensure();
		if (!this.ctx || !this.master) return;
		const t = this.t;
		// Rapid chromatic ascent — C#3, D3, Eb3, E3 staggered
		[139, 147, 156, 165].forEach((freq, i) => {
			const osc = this.ctx!.createOscillator();
			const lp  = this.ctx!.createBiquadFilter();
			const g   = this.ctx!.createGain();
			osc.type = 'sawtooth'; lp.type = 'lowpass'; lp.frequency.value = 1800;
			osc.frequency.value = freq;
			g.gain.setValueAtTime(0,    t + i * 0.06);
			g.gain.linearRampToValueAtTime(0.18, t + i * 0.06 + 0.01);
			g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.06 + 0.55);
			osc.connect(lp); lp.connect(g); g.connect(this.master!);
			osc.start(t + i * 0.06); osc.stop(t + i * 0.06 + 0.65);
		});
	}

	/** Dramatic finish: crash cymbal → sub boom → descending horn → gong ring. */
	finish() {
		this.pause();
		this.ensure();
		if (!this.ctx || !this.master) return;
		if (this.ctx.state === 'suspended') this.ctx.resume();
		const t = this.t;

		// — Crash cymbal
		const cLen = Math.floor(this.ctx.sampleRate * 0.65);
		const cBuf = this.ctx.createBuffer(1, cLen, this.ctx.sampleRate);
		const cd   = cBuf.getChannelData(0);
		for (let i = 0; i < cLen; i++) cd[i] = Math.random() * 2 - 1;
		const crash = this.ctx.createBufferSource();
		crash.buffer = cBuf;
		const cf = this.ctx.createBiquadFilter();
		cf.type = 'bandpass'; cf.frequency.value = 5500; cf.Q.value = 0.35;
		const cg = this.ctx.createGain();
		cg.gain.setValueAtTime(0.78, t);
		cg.gain.exponentialRampToValueAtTime(0.001, t + 0.6);
		crash.connect(cf); cf.connect(cg); cg.connect(this.master);
		crash.start(t); crash.stop(t + 0.7);

		// — Sub boom (low sine)
		const boom  = this.ctx.createOscillator();
		const bGain = this.ctx.createGain();
		boom.type   = 'sine'; boom.frequency.value = 48;
		bGain.gain.setValueAtTime(0.75, t);
		bGain.gain.exponentialRampToValueAtTime(0.001, t + 0.85);
		boom.connect(bGain); bGain.connect(this.master);
		boom.start(t); boom.stop(t + 0.95);

		// — Descending horn (sawtooth through lowpass, pitch falls)
		const horn  = this.ctx.createOscillator();
		const hFilt = this.ctx.createBiquadFilter();
		const hGain = this.ctx.createGain();
		hFilt.type  = 'lowpass'; hFilt.frequency.value = 750; hFilt.Q.value = 1.8;
		horn.type   = 'sawtooth';
		horn.frequency.setValueAtTime(220, t + 0.04);
		horn.frequency.exponentialRampToValueAtTime(88, t + 1.5);
		hGain.gain.setValueAtTime(0, t);
		hGain.gain.linearRampToValueAtTime(0.42, t + 0.08);
		hGain.gain.setValueAtTime(0.42, t + 1.0);
		hGain.gain.exponentialRampToValueAtTime(0.001, t + 2.4);
		horn.connect(hFilt); hFilt.connect(hGain); hGain.connect(this.master);
		horn.start(t + 0.03); horn.stop(t + 2.5);

		// — Gong ring (long sine decay)
		const gong  = this.ctx.createOscillator();
		const gGain = this.ctx.createGain();
		gong.type   = 'sine'; gong.frequency.value = 110;
		gGain.gain.setValueAtTime(0.5, t);
		gGain.gain.exponentialRampToValueAtTime(0.001, t + 3.4);
		gong.connect(gGain); gGain.connect(this.master);
		gong.start(t); gong.stop(t + 3.5);
	}

	toggleMute(): boolean {
		this._muted = !this._muted;
		if (this.master && this.ctx) {
			this.master.gain.linearRampToValueAtTime(
				this._muted ? 0 : 0.82,
				this.ctx.currentTime + 0.08
			);
		}
		return this._muted;
	}

	destroy() {
		this._playing = false;
		if (this.beatTimer) clearTimeout(this.beatTimer);
		try { this.droneOsc1?.stop(); } catch { /* ok */ }
		try { this.droneOsc2?.stop(); } catch { /* ok */ }
		try { this.lfoOsc?.stop();    } catch { /* ok */ }
		try { this.sandSrc?.stop();   } catch { /* ok */ }
		this.ctx?.close();
		this.ctx = null;
	}
}
