<script lang="ts">
	import { tweened } from 'svelte/motion';
	import { linear } from 'svelte/easing';
	import { onMount, onDestroy } from 'svelte';
	import Hourglass     from '$lib/components/Hourglass.svelte';
	import ParticleField from '$lib/components/ParticleField.svelte';
	import { SoundEngine } from '$lib/sound';

	// Sand coordinate constants (must match Hourglass.svelte clip paths)
	const T_TOP = 27, T_NECK = 147, B_NECK = 153, B_BOT = 273;

	const DURATIONS = [
		{ label: '30s', value: 30  },
		{ label: '1m',  value: 60  },
		{ label: '2m',  value: 120 },
		{ label: '3m',  value: 180 },
	];

	let duration   = 60;
	let elapsed    = 0;
	let isRunning  = false;
	let isFinished = false;
	let flashKey   = 0;

	let interval: ReturnType<typeof setInterval> | null = null;

	// ── Sound engine (client-only) ───────────────────────────────────
	let sound: SoundEngine | null = null;
	let muted = false;
	let prevUrgency: 'normal' | 'warn' | 'danger' = 'normal';

	onMount(() => { sound = new SoundEngine(); });

	const topSand = tweened(T_TOP, { duration: 950, easing: linear });
	const botSand = tweened(B_BOT, { duration: 950, easing: linear });

	$: progress  = Math.min(elapsed / duration, 1);
	$: remaining = Math.max(duration - elapsed, 0);

	$: urgency =
		progress >= 0.90 ? 'danger' :
		progress >= 0.65 ? 'warn'   :
		                   'normal';

	$: topSand.set(T_TOP + (T_NECK - T_TOP) * progress);
	$: botSand.set(B_BOT - (B_BOT - B_NECK) * progress);

	// ── Urgency colour tokens ────────────────────────────────────────
	$: accent =
		urgency === 'danger' ? '#f87171' :
		urgency === 'warn'   ? '#fb923c' :
		isFinished           ? '#f87171' :
		                       '#d4af37';

	$: bgGlow =
		urgency === 'danger' ? 'rgba(127,29,29,0.55)' :
		urgency === 'warn'   ? 'rgba(124,45,0,0.48)'  :
		                       'rgba(100,65,0,0.38)';

	$: ringColor =
		urgency === 'danger' ? 'rgba(248,113,113,0.18)' :
		urgency === 'warn'   ? 'rgba(251,146,60,0.15)'  :
		                       'rgba(212,175,55,0.12)';

	$: haloColor =
		urgency === 'danger' ? 'rgba(239,68,68,0.22)' :
		urgency === 'warn'   ? 'rgba(249,115,22,0.18)' :
		                       'rgba(212,175,55,0.14)';

	// ── Timer logic ──────────────────────────────────────────────────
	function start() {
		const freshStart = elapsed === 0 || isFinished;
		if (isFinished) reset();
		isRunning = true;
		interval  = setInterval(tick, 1000);
		sound?.start(freshStart);
	}

	function pause() {
		sound?.pause();
		isRunning = false;
		if (interval) { clearInterval(interval); interval = null; }
	}

	function tick() {
		elapsed = Math.min(elapsed + 1, duration);
		const p = elapsed / duration;
		sound?.update(p);

		// Detect urgency-zone crossings for musical stings
		const newUrg: 'normal' | 'warn' | 'danger' =
			p >= 0.90 ? 'danger' : p >= 0.65 ? 'warn' : 'normal';
		if (newUrg !== prevUrgency) {
			if (newUrg === 'warn')   sound?.playWarnSting();
			if (newUrg === 'danger') sound?.playDangerSting();
			prevUrgency = newUrg;
		}

		if (elapsed >= duration) {
			isRunning  = false;
			isFinished = true;
			flashKey++;
			sound?.finish();
			if (interval) { clearInterval(interval); interval = null; }
		}
	}

	function reset() {
		sound?.pause();
		isRunning    = false;
		elapsed      = 0;
		isFinished   = false;
		prevUrgency  = 'normal';
		if (interval) { clearInterval(interval); interval = null; }
		topSand.set(T_TOP, { duration: 0 });
		botSand.set(B_BOT, { duration: 0 });
	}

	function toggleMuteSound() {
		if (sound) muted = sound.toggleMute();
	}

	function setDuration(d: number) {
		if (isRunning) return;
		duration = d;
		reset();
	}

	function formatTime(s: number): string {
		const m   = Math.floor(s / 60);
		const sec = s % 60;
		if (duration >= 60 || m > 0) return `${m}:${sec.toString().padStart(2, '0')}`;
		return `${sec}`;
	}

	onDestroy(() => {
		if (interval) clearInterval(interval);
		sound?.destroy();
	});
</script>

<svelte:head><title>Player Turn</title></svelte:head>

<!-- ── Screen-flash overlay on finish (key restarts animation) ── -->
{#key flashKey}
	{#if isFinished}
		<div class="flash-overlay" aria-hidden="true"/>
	{/if}
{/key}

<!-- ── Atmospheric background ─────────────────────────────────── -->
<div
	class="fixed inset-0 -z-10 transition-all duration-1000"
	style="background:
		radial-gradient(ellipse 130% 90% at 50% 52%, {bgGlow} 0%, transparent 68%),
		radial-gradient(ellipse 60% 40% at 50% 52%, rgba(0,0,0,0.4) 0%, transparent 100%),
		#06030f;"
/>

<!-- ── Floating ember particles ───────────────────────────────── -->
<div class="fixed inset-0 -z-10">
	<ParticleField {urgency} />
</div>

<!-- ── Main layout ────────────────────────────────────────────── -->
<div class="min-h-screen flex flex-col items-center justify-between px-5 py-6 select-none overflow-hidden">

	<!-- ── TOP: heading + duration picker ──────────────────────── -->
	<div class="flex flex-col items-center gap-3 w-full max-w-xs pt-safe">
		<div class="flex items-center w-full justify-between px-1">
			<!-- spacer to balance the mute button -->
			<div class="w-7"/>
			<h1
				class="tracking-[0.45em] text-xs uppercase transition-colors duration-700"
				style="font-family:'Cinzel',serif; color:{accent}; text-shadow: 0 0 20px {accent}66;"
			>
				Player Turn
			</h1>
			<!-- Mute toggle -->
			<button
				class="w-7 h-7 flex items-center justify-center rounded-full transition-all duration-200 mute-btn"
				style="color:{muted ? 'rgba(255,255,255,0.2)' : accent}; opacity:{muted ? 0.45 : 0.65};"
				on:click={toggleMuteSound}
				title={muted ? 'Unmute' : 'Mute'}
				aria-label={muted ? 'Unmute sounds' : 'Mute sounds'}
			>
				{#if muted}
					<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
						<path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v2.21l2.45 2.45c.03-.2.05-.41.05-.63zm2.5 0c0 .94-.2 1.82-.54 2.64l1.51 1.51C20.63 14.91 21 13.5 21 12c0-4.28-2.99-7.86-7-8.77v2.06c2.89.86 5 3.54 5 6.71zM4.27 3L3 4.27 7.73 9H3v6h4l5 5v-6.73l4.25 4.25c-.67.52-1.42.93-2.25 1.18v2.06c1.38-.31 2.63-.95 3.69-1.81L19.73 21 21 19.73l-9-9L4.27 3z"/>
					</svg>
				{:else}
					<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
						<path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z"/>
					</svg>
				{/if}
			</button>
		</div>

		<div class="flex gap-2">
			{#each DURATIONS as d}
				<button
					class="px-3 py-1.5 rounded-full text-xs font-medium border transition-all duration-300 {
						isRunning ? 'opacity-30 cursor-not-allowed' : 'cursor-pointer hover:scale-105'
					}"
					style="
						background: {d.value === duration && !isRunning ? accent + '22' : 'rgba(255,255,255,0.03)'};
						border-color: {d.value === duration && !isRunning ? accent + '66' : 'rgba(255,255,255,0.1)'};
						color: {d.value === duration && !isRunning ? accent : '#6b7280'};
					"
					on:click={() => setDuration(d.value)}
					disabled={isRunning}
				>
					{d.label}
				</button>
			{/each}
		</div>
	</div>

	<!-- ── CENTRE: hourglass with decorative rings ──────────────── -->
	<div class="relative flex items-center justify-center my-2" style="width: min(260px, 70vw); aspect-ratio: 200/300;">

		<!-- Outer slow-spinning runic ring -->
		<svg class="absolute inset-[-20%] w-[140%] h-[140%] pointer-events-none" viewBox="0 0 300 300" aria-hidden="true">
			<circle cx="150" cy="150" r="136"
				fill="none"
				stroke={ringColor}
				stroke-width="1"
				stroke-dasharray="3 18"
				style="transform-origin:150px 150px; animation: spinCW 40s linear infinite;">
			</circle>
			<circle cx="150" cy="150" r="118"
				fill="none"
				stroke={ringColor}
				stroke-width="0.6"
				stroke-dasharray="1 28"
				style="transform-origin:150px 150px; animation: spinCCW 28s linear infinite;">
			</circle>
			<!-- 8 rune markers on outer ring -->
			{#each Array.from({length: 8}, (_, i) => i) as i}
				{@const angle = (i * 45 * Math.PI) / 180}
				{@const mx = 150 + 136 * Math.cos(angle)}
				{@const my = 150 + 136 * Math.sin(angle)}
				<circle cx={mx} cy={my} r="2.5" fill={ringColor} style="transform-origin:150px 150px; animation: spinCW 40s linear infinite;"/>
			{/each}
		</svg>

		<!-- Ambient halo behind hourglass -->
		<div
			class="absolute inset-0 rounded-full pointer-events-none transition-all duration-1000"
			style="
				background: radial-gradient(ellipse at center, {haloColor} 0%, transparent 70%);
				transform: scaleY(1.5);
				filter: blur(18px);
			"
		/>

		<!-- Hourglass wrapper — levitate + urgency pulse + flip on done -->
		{#key isFinished}
			<div
				class="w-full h-full relative z-10"
				class:hg-float={!isFinished}
				class:hg-warn={urgency === 'warn' && !isFinished}
				class:hg-danger={urgency === 'danger' && !isFinished}
				class:hg-done={isFinished}
				style="filter: drop-shadow(0 0 14px {accent}55) drop-shadow(0 2px 40px {accent}22);"
			>
				<Hourglass
					topSandY={$topSand}
					botSandY={$botSand}
					{isRunning}
					{urgency}
				/>
			</div>
		{/key}
	</div>

	<!-- ── BOTTOM: time display + controls ──────────────────────── -->
	<div class="flex flex-col items-center gap-4 w-full max-w-xs pb-safe">

		<!-- Time / DONE display -->
		<div class="text-center relative">
			{#if isFinished}
				<div
					class="done-text font-bold tracking-widest uppercase"
					style="
						font-family:'Cinzel',serif;
						font-size: clamp(2rem, 12vw, 3.2rem);
						color: #f87171;
						text-shadow: 0 0 40px rgba(239,68,68,0.7), 0 0 80px rgba(239,68,68,0.3);
					"
				>
					Time's Up!
				</div>
			{:else}
				<div
					class="tabular-nums font-bold leading-none transition-all duration-500"
					style="
						font-family:'JetBrains Mono', monospace;
						font-size: clamp(4rem, 22vw, 6rem);
						color: {accent};
						text-shadow: 0 0 40px {accent}88, 0 0 80px {accent}33;
						letter-spacing: -0.03em;
					"
				>
					{formatTime(remaining)}
				</div>
			{/if}

			<!-- Status label -->
			<p
				class="text-xs tracking-[0.35em] uppercase mt-2 transition-all duration-500"
				style="color: {accent}80;"
			>
				{isFinished ? 'Round ended' : isRunning ? 'Running' : elapsed > 0 ? 'Paused' : 'Ready'}
			</p>
		</div>

		<!-- Progress track -->
		<div class="w-full h-px bg-white/5 rounded-full overflow-hidden">
			<div
				class="h-full rounded-full transition-all duration-700"
				style="width:{progress*100}%; background:linear-gradient(90deg,{accent}88,{accent}); box-shadow:0 0 12px {accent};"
			/>
		</div>

		<!-- Main action button -->
		<button
			class="action-btn w-full py-4 rounded-2xl font-semibold text-lg transition-all duration-300 active:scale-95 flex items-center justify-center gap-3"
			style="
				font-family:'Cinzel',serif;
				background: {accent}18;
				border: 1.5px solid {accent}55;
				color: {accent};
				box-shadow: 0 0 30px {accent}18, inset 0 1px 0 {accent}22;
				letter-spacing:0.06em;
			"
			on:click={isRunning ? pause : start}
		>
			{#if isRunning}
				<svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
					<rect x="2" y="1" width="5" height="14" rx="1.5"/>
					<rect x="9" y="1" width="5" height="14" rx="1.5"/>
				</svg>
				Pause
			{:else if isFinished}
				<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round">
					<path d="M13 8A5 5 0 1 1 9 3.1"/>
					<polyline points="9,1 13,3 11,7"/>
				</svg>
				Again
			{:else}
				<svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
					<polygon points="3,1 15,8 3,15"/>
				</svg>
				Start
			{/if}
		</button>

		<!-- Secondary row: reset + nav -->
		<div class="flex items-center justify-between w-full px-1">
			{#if elapsed > 0 || isRunning}
				<button
					class="flex items-center gap-1.5 text-xs transition-colors duration-200"
					style="color: rgba(255,255,255,0.2);"
					on:click={reset}
					on:mouseenter={e => (e.currentTarget.style.color = 'rgba(255,255,255,0.5)')}
					on:mouseleave={e => (e.currentTarget.style.color = 'rgba(255,255,255,0.2)')}
				>
					<svg width="13" height="13" viewBox="0 0 13 13" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round">
						<path d="M2 6.5a4.5 4.5 0 1 1 1.3 3.1"/>
						<polyline points="0.5,4.5 2,6.5 4,5"/>
					</svg>
					Reset
				</button>
			{:else}
				<span/>
			{/if}

			<a
				href="/combat"
				class="flex items-center gap-1.5 text-xs transition-colors duration-200"
				style="color: rgba(255,255,255,0.18);"
			>
				Combat
				<svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round">
					<line x1="1" y1="6" x2="11" y2="6"/>
					<polyline points="7,2 11,6 7,10"/>
				</svg>
			</a>
		</div>
	</div>
</div>

<style>
	/* ── Screen flash on finish ────────────────────────────── */
	.flash-overlay {
		position: fixed; inset: 0; z-index: 100; pointer-events: none;
		background: rgba(220, 38, 38, 0.25);
		animation: screenFlash 1.2s ease-out forwards;
	}
	@keyframes screenFlash {
		0%         { opacity: 1; }
		30%        { opacity: 0.7; }
		60%, 100%  { opacity: 0; }
	}

	/* ── Hourglass motion states ───────────────────────────── */
	.hg-float {
		animation: levitate 4.5s ease-in-out infinite;
	}
	.hg-warn {
		animation: levitate 4.5s ease-in-out infinite, breatheWarn 2.2s ease-in-out infinite;
	}
	.hg-danger {
		animation: levitate 4.5s ease-in-out infinite, breatheDanger 1.1s ease-in-out infinite;
	}
	.hg-done {
		animation: flipDone 1.15s cubic-bezier(0.4, 0, 0.2, 1) forwards,
		           doneGlow  2s ease-in-out 1.15s infinite;
	}

	@keyframes levitate {
		0%, 100% { transform: translateY(0); }
		50%      { transform: translateY(-10px); }
	}
	@keyframes breatheWarn {
		0%, 100% { filter: brightness(1) saturate(1); }
		50%      { filter: brightness(1.15) saturate(1.3); }
	}
	@keyframes breatheDanger {
		0%, 100% { filter: brightness(1) saturate(1); transform: translateY(0); }
		50%      { filter: brightness(1.2) saturate(1.5); transform: translateY(-8px) scale(1.02); }
	}
	@keyframes flipDone {
		0%   { transform: translateY(0) rotate(0deg)   scale(1); }
		20%  { transform: translateY(-6px) rotate(-10deg) scale(0.97); }
		55%  { transform: translateY(-4px) rotate(186deg) scale(0.97); }
		78%  { transform: translateY(0) rotate(178deg) scale(0.99); }
		100% { transform: translateY(0) rotate(180deg) scale(1); }
	}
	@keyframes doneGlow {
		0%, 100% { filter: brightness(1)    drop-shadow(0 0 10px rgba(239,68,68,0.35)); }
		50%      { filter: brightness(1.18) drop-shadow(0 0 28px rgba(239,68,68,0.65)); }
	}

	/* ── "Time's Up" text entrance ─────────────────────────── */
	.done-text {
		animation: doneTextIn 0.6s 1.0s cubic-bezier(0.2, 0, 0, 1) both;
	}
	@keyframes doneTextIn {
		from { opacity: 0; transform: scale(0.8) translateY(8px); letter-spacing: 0.1em; }
		to   { opacity: 1; transform: scale(1)   translateY(0);   }
	}

	/* ── Ring spin keyframes (used via inline style) ───────── */
	@keyframes spinCW  { to { transform: rotate(360deg);  } }
	@keyframes spinCCW { to { transform: rotate(-360deg); } }

	/* ── Action button hover lift ──────────────────────────── */
	.action-btn:hover {
		transform: translateY(-1px);
		box-shadow: 0 4px 24px var(--accent, rgba(212,175,55,0.3));
	}

	/* ── Mute button ───────────────────────────────────────── */
	.mute-btn:hover { opacity: 1 !important; }

	/* ── Safe area padding (notch phones) ──────────────────── */
	.pt-safe { padding-top: env(safe-area-inset-top, 0px); }
	.pb-safe { padding-bottom: env(safe-area-inset-bottom, 0px); }
</style>
