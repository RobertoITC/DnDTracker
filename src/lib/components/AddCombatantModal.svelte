<script lang="ts">
	import { combat, type CombatantType } from '$lib/stores/combat';
	import { fade, fly } from 'svelte/transition';
	import { createEventDispatcher } from 'svelte';

	const dispatch = createEventDispatcher();

	let name = '';
	let type: CombatantType = 'monster';
	let initiative = 10;
	let hp = 20;
	let maxHp = 20;
	let ac = 12;
	let speed = 30;

	function setType(t: string) { type = t as CombatantType; }

	const PRESETS = [
		{ name: 'Goblin', type: 'monster' as const, initiative: 6, hp: 7, maxHp: 7, ac: 15, speed: 30 },
		{ name: 'Orc', type: 'monster' as const, initiative: 2, hp: 15, maxHp: 15, ac: 13, speed: 30 },
		{ name: 'Skeleton', type: 'monster' as const, initiative: 2, hp: 13, maxHp: 13, ac: 13, speed: 30 },
		{ name: 'Wolf', type: 'monster' as const, initiative: 2, hp: 11, maxHp: 11, ac: 13, speed: 40 },
		{ name: 'Zombie', type: 'monster' as const, initiative: -2, hp: 22, maxHp: 22, ac: 8, speed: 20 },
		{ name: 'Bandit', type: 'npc' as const, initiative: 2, hp: 11, maxHp: 11, ac: 12, speed: 30 },
	];

	function applyPreset(p: typeof PRESETS[number]) {
		name = p.name;
		type = p.type;
		initiative = p.initiative;
		hp = p.hp;
		maxHp = p.maxHp;
		ac = p.ac;
		speed = p.speed;
	}

	function submit() {
		if (!name.trim()) return;
		combat.addCombatant({ name: name.trim(), type, initiative, hp, maxHp, ac, speed });
		dispatch('close');
	}

	function onHpChange() {
		if (hp > maxHp) maxHp = hp;
	}

	function onMaxHpChange() {
		if (hp > maxHp) hp = maxHp;
	}
</script>

<div
	class="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4"
	transition:fade={{ duration: 150 }}
>
	<!-- Backdrop -->
	<button
		class="absolute inset-0 bg-black/60 backdrop-blur-sm"
		on:click={() => dispatch('close')}
		tabindex="-1"
		aria-label="Close"
	/>

	<!-- Modal -->
	<div
		class="relative w-full max-w-md card-stone p-5 space-y-4 max-h-[90vh] overflow-y-auto scrollbar-thin"
		transition:fly={{ y: 30, duration: 250 }}
	>
		<div class="flex items-center justify-between">
			<h2 class="text-lg font-bold text-parchment" style="font-family: 'Cinzel', serif;">
				Add Combatant
			</h2>
			<button class="btn-ghost p-1.5 rounded" on:click={() => dispatch('close')}>
				<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2">
					<line x1="3" y1="3" x2="13" y2="13"/><line x1="13" y1="3" x2="3" y2="13"/>
				</svg>
			</button>
		</div>

		<!-- Quick presets -->
		<div>
			<p class="text-xs text-stone-500 uppercase tracking-wide mb-2">Quick Presets</p>
			<div class="flex flex-wrap gap-1.5">
				{#each PRESETS as preset}
					<button
						class="text-xs px-2.5 py-1 rounded-lg bg-stone-800/60 border border-stone-700/40 hover:border-stone-500/60 text-stone-400 hover:text-parchment transition-all"
						on:click={() => applyPreset(preset)}
					>
						{preset.name}
					</button>
				{/each}
			</div>
		</div>

		<div class="divider-rune">or custom</div>

		<!-- Name -->
		<div>
			<label class="text-xs text-stone-500 uppercase tracking-wide block mb-1.5">Name</label>
			<input
				type="text"
				bind:value={name}
				placeholder="e.g. Ogre, Thorin Oakenshield..."
				class="w-full bg-stone-800/60 border border-stone-700/50 rounded-lg px-3 py-2.5 text-sm text-parchment placeholder-stone-600 focus:outline-none focus:border-gold/40 focus:ring-1 focus:ring-gold/20 transition-all"
				on:keydown={(e) => e.key === 'Enter' && submit()}
				autofocus
			/>
		</div>

		<!-- Type -->
		<div>
			<label class="text-xs text-stone-500 uppercase tracking-wide block mb-1.5">Type</label>
			<div class="grid grid-cols-3 gap-2">
				{#each ['player', 'monster', 'npc'] as t}
					<button
						class="py-2 rounded-lg border text-sm font-medium transition-all {type === t
							? 'bg-amber-900/20 border-amber-700/40 text-amber-400'
							: 'bg-stone-800/40 border-stone-700/40 text-stone-500'}"
						on:click={() => setType(t)}
					>
						{t === 'player' ? '⚔️' : t === 'monster' ? '🐉' : '👤'}
						{t}
					</button>
				{/each}
			</div>
		</div>

		<!-- Stats grid -->
		<div class="grid grid-cols-2 gap-3">
			<div>
				<label class="text-xs text-stone-500 uppercase tracking-wide block mb-1.5">Initiative</label>
				<input
					type="number"
					bind:value={initiative}
					class="w-full bg-stone-800/60 border border-stone-700/50 rounded-lg px-3 py-2.5 text-sm text-parchment focus:outline-none focus:border-gold/40 transition-all text-center tabular-nums"
				/>
			</div>
			<div>
				<label class="text-xs text-stone-500 uppercase tracking-wide block mb-1.5">AC</label>
				<input
					type="number"
					bind:value={ac}
					min="1"
					class="w-full bg-stone-800/60 border border-stone-700/50 rounded-lg px-3 py-2.5 text-sm text-parchment focus:outline-none focus:border-gold/40 transition-all text-center tabular-nums"
				/>
			</div>
			<div>
				<label class="text-xs text-stone-500 uppercase tracking-wide block mb-1.5">Current HP</label>
				<input
					type="number"
					bind:value={hp}
					min="0"
					on:input={onHpChange}
					class="w-full bg-stone-800/60 border border-stone-700/50 rounded-lg px-3 py-2.5 text-sm text-green-400 focus:outline-none focus:border-green-800/50 transition-all text-center tabular-nums"
				/>
			</div>
			<div>
				<label class="text-xs text-stone-500 uppercase tracking-wide block mb-1.5">Max HP</label>
				<input
					type="number"
					bind:value={maxHp}
					min="1"
					on:input={onMaxHpChange}
					class="w-full bg-stone-800/60 border border-stone-700/50 rounded-lg px-3 py-2.5 text-sm text-parchment focus:outline-none focus:border-gold/40 transition-all text-center tabular-nums"
				/>
			</div>
			<div class="col-span-2">
				<label class="text-xs text-stone-500 uppercase tracking-wide block mb-1.5">Speed (ft)</label>
				<input
					type="number"
					bind:value={speed}
					min="0"
					step="5"
					class="w-full bg-stone-800/60 border border-stone-700/50 rounded-lg px-3 py-2.5 text-sm text-parchment focus:outline-none focus:border-gold/40 transition-all text-center tabular-nums"
				/>
			</div>
		</div>

		<!-- Submit -->
		<button
			class="w-full btn-gold py-3 text-base font-semibold mt-2"
			style="font-family: 'Cinzel', serif;"
			on:click={submit}
			disabled={!name.trim()}
		>
			Add to Combat
		</button>
	</div>
</div>
