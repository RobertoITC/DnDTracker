<script lang="ts">
	import { combat, formatTime } from '$lib/stores/combat';
	import { tweened } from 'svelte/motion';
	import { cubicOut } from 'svelte/easing';
	import { derived } from 'svelte/store';

	const TURN_WARN = 30;
	const TURN_DANGER = 60;

	const dashProgress = tweened(0, { duration: 800, easing: cubicOut });

	$: elapsed = $combat.turnElapsed;
	$: total = $combat.totalElapsed;
	$: isRunning = $combat.isRunning;
	$: round = $combat.round;

	$: {
		const progress = Math.min(elapsed / TURN_DANGER, 1);
		dashProgress.set(progress);
	}

	$: timerColor =
		elapsed >= TURN_DANGER ? '#ef4444' :
		elapsed >= TURN_WARN   ? '#f97316' :
		'#d4af37';

	$: bgColor =
		elapsed >= TURN_DANGER ? 'rgba(239,68,68,0.08)' :
		elapsed >= TURN_WARN   ? 'rgba(249,115,22,0.08)' :
		'rgba(212,175,55,0.06)';

	const RADIUS = 54;
	const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
	$: strokeDashoffset = CIRCUMFERENCE * (1 - $dashProgress);
</script>

<div class="flex flex-col items-center gap-4">
	<!-- Round badge -->
	<div class="flex items-center gap-2">
		<span class="text-stone-500 text-sm uppercase tracking-widest font-medium">Round</span>
		<span
			class="text-2xl font-bold text-gold"
			style="font-family: 'Cinzel', serif; text-shadow: 0 0 15px rgba(212,175,55,0.4);"
		>
			{round}
		</span>
	</div>

	<!-- Circular timer -->
	<div class="relative flex items-center justify-center" style="width: 140px; height: 140px;">
		<!-- Background glow -->
		<div
			class="absolute inset-0 rounded-full transition-colors duration-1000"
			style="background: {bgColor}; filter: blur(12px);"
		/>

		<!-- SVG ring -->
		<svg width="140" height="140" viewBox="0 0 140 140" class="absolute inset-0 -rotate-90">
			<!-- Track -->
			<circle
				cx="70" cy="70" r={RADIUS}
				fill="none"
				stroke="rgba(68,64,60,0.4)"
				stroke-width="6"
			/>
			<!-- Progress arc -->
			<circle
				cx="70" cy="70" r={RADIUS}
				fill="none"
				stroke={timerColor}
				stroke-width="6"
				stroke-linecap="round"
				stroke-dasharray={CIRCUMFERENCE}
				stroke-dashoffset={strokeDashoffset}
				style="transition: stroke 0.5s ease; filter: drop-shadow(0 0 6px {timerColor}66);"
			/>
		</svg>

		<!-- Center time display -->
		<div class="relative flex flex-col items-center">
			<span
				class="text-4xl font-bold tabular-nums leading-none transition-colors duration-500"
				style="font-family: 'JetBrains Mono', monospace; color: {timerColor}; text-shadow: 0 0 20px {timerColor}88;"
			>
				{formatTime(elapsed)}
			</span>
			<span class="text-stone-500 text-xs mt-1 uppercase tracking-wide">turn</span>
		</div>

		<!-- Pulsing dot when running -->
		{#if isRunning}
			<div
				class="absolute top-3 right-3 w-2.5 h-2.5 rounded-full animate-pulse"
				style="background: {timerColor}; box-shadow: 0 0 8px {timerColor};"
			/>
		{/if}
	</div>

	<!-- Total time -->
	<div class="text-center">
		<span class="text-stone-500 text-xs uppercase tracking-wider">Combat: </span>
		<span class="text-stone-400 text-sm font-medium tabular-nums" style="font-family: 'JetBrains Mono', monospace;">
			{formatTime(total)}
		</span>
	</div>

	<!-- Controls -->
	<div class="flex gap-2">
		{#if !isRunning && $combat.combatants.length > 0}
			<button
				class="btn-gold text-sm px-5 py-2 flex items-center gap-2"
				on:click={() => combat.startCombat()}
			>
				<svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor">
					<polygon points="2,1 11,6 2,11"/>
				</svg>
				Start
			</button>
		{/if}

		{#if isRunning}
			<button class="btn-ghost text-sm" on:click={() => combat.prevTurn()}>
				<svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor">
					<polygon points="12,2 3,7 12,12"/>
					<rect x="1" y="2" width="2" height="10"/>
				</svg>
			</button>
			<button
				class="btn-gold text-sm px-5 py-2 flex items-center gap-2"
				on:click={() => combat.nextTurn()}
			>
				Next
				<svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor">
					<polygon points="1,1 10,6 1,11"/>
				</svg>
			</button>
		{/if}

		{#if $combat.combatants.length > 0}
			<button class="btn-crimson text-xs" on:click={() => combat.endCombat()}>
				End
			</button>
		{/if}
	</div>
</div>
