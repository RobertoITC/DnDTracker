<script lang="ts">
	import { onMount } from 'svelte';

	export let urgency: 'normal' | 'warn' | 'danger' = 'normal';

	interface Particle {
		id: number; x: number; startY: number;
		size: number; dur: number; delay: number;
		dx: number; opacity: number;
	}

	// Deterministic pseudo-random by index (avoids SSR mismatch)
	function r(seed: number) {
		const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
		return x - Math.floor(x);
	}

	let particles: Particle[] = [];

	onMount(() => {
		particles = Array.from({ length: 32 }, (_, i) => ({
			id: i,
			x:       r(i * 7)      * 100,
			startY:  20 + r(i * 13) * 80,
			size:    1.2 + r(i * 3)  * 2.8,
			dur:     5   + r(i * 17) * 11,
			delay:  -(r(i * 11)    * 14),
			dx:     (r(i * 19) - 0.5) * 90,
			opacity: 0.25 + r(i * 5) * 0.55,
		}));
	});

	$: color =
		urgency === 'danger' ? '#f87171' :
		urgency === 'warn'   ? '#fb923c' :
		                       '#d4af37';
</script>

<div class="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden="true">
	{#each particles as p (p.id)}
		<div
			class="absolute rounded-full particle"
			style="
				left: {p.x}%;
				top: {p.startY}%;
				width: {p.size}px;
				height: {p.size}px;
				background: {color};
				--max-op: {p.opacity};
				--dx: {p.dx}px;
				animation-duration: {p.dur}s;
				animation-delay: {p.delay}s;
			"
		/>
	{/each}
</div>

<style>
	.particle {
		opacity: 0;
		animation-name: rise;
		animation-timing-function: linear;
		animation-iteration-count: infinite;
	}

	@keyframes rise {
		0%   { transform: translate(0, 0)          scale(1);   opacity: 0; }
		6%   { opacity: var(--max-op); }
		85%  { opacity: calc(var(--max-op) * 0.35); }
		100% { transform: translate(var(--dx), -140px) scale(0.15); opacity: 0; }
	}
</style>
