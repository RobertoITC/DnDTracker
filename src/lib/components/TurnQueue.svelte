<script lang="ts">
	import { combat, hpPercent } from '$lib/stores/combat';
	import { flip } from 'svelte/animate';
	import { fade } from 'svelte/transition';

	$: combatants = $combat.combatants;
	$: currentIndex = $combat.currentIndex;
	$: isRunning = $combat.isRunning;
</script>

<div class="space-y-1.5">
	{#if combatants.length === 0}
		<div class="text-center py-8 text-stone-600">
			<div class="text-4xl mb-2">⚔️</div>
			<p class="text-sm">No combatants yet</p>
			<p class="text-xs mt-1 text-stone-700">Add creatures to begin</p>
		</div>
	{:else}
		{#each combatants as combatant, i (combatant.id)}
			{@const pct = hpPercent(combatant)}
			{@const hpColor = pct > 60 ? '#22c55e' : pct > 30 ? '#f97316' : pct > 0 ? '#ef4444' : '#374151'}
			<button
				class="w-full text-left rounded-lg border px-3 py-2.5 flex items-center gap-3 transition-all duration-200 group {i !== currentIndex ? 'border-stone-700/40 bg-stone-900/40 hover:bg-stone-800/40' : ''}"
				animate:flip={{ duration: 300 }}
				transition:fade={{ duration: 150 }}
				style={i === currentIndex
					? `border-color: ${combatant.color}70; background: ${combatant.color}12; box-shadow: 0 0 12px ${combatant.color}10;`
					: ''}
				on:click={() => isRunning && combat.jumpTo(i)}
				disabled={!isRunning}
			>
				<!-- Position number -->
				<span
					class="flex-shrink-0 text-xs font-bold w-5 text-center"
					style="color: {i === currentIndex ? combatant.color : '#57534e'}; font-family: 'JetBrains Mono', monospace;"
				>
					{i + 1}
				</span>

				<!-- Color dot -->
				<div
					class="flex-shrink-0 w-2.5 h-2.5 rounded-full"
					style="background: {combatant.color}; box-shadow: {i === currentIndex ? `0 0 6px ${combatant.color}` : 'none'};"
				/>

				<!-- Name + type -->
				<div class="flex-1 min-w-0">
					<div class="flex items-center gap-1.5">
						<span
							class="text-sm font-medium truncate"
							style="color: {i === currentIndex ? combatant.color : '#d6d3d1'}; font-family: 'Cinzel', serif;"
						>
							{combatant.name}
						</span>
						{#if combatant.conditions.length > 0}
							<span class="text-xs text-orange-400 flex-shrink-0">({combatant.conditions.length})</span>
						{/if}
					</div>
					<!-- Mini HP bar -->
					<div class="w-full bg-stone-800 rounded-full h-1 mt-1 overflow-hidden">
						<div
							class="h-1 rounded-full transition-all duration-500"
							style="width: {pct}%; background: {hpColor};"
						/>
					</div>
				</div>

				<!-- Stats -->
				<div class="flex-shrink-0 flex items-center gap-2 text-xs tabular-nums" style="font-family: 'JetBrains Mono', monospace;">
					<span class="text-stone-500">
						<span style="color: {pct > 30 ? '#86efac' : '#fca5a5'};">{combatant.hp}</span>
						<span class="text-stone-700">/{combatant.maxHp}</span>
					</span>
					<span class="text-stone-600 border border-stone-700/50 px-1.5 py-0.5 rounded">
						AC {combatant.ac}
					</span>
				</div>

				<!-- Active arrow -->
				{#if i === currentIndex && isRunning}
					<div class="flex-shrink-0">
						<svg width="12" height="12" viewBox="0 0 12 12" fill="none" style="color: {combatant.color}">
							<polygon points="1,1 11,6 1,11" fill="currentColor"/>
						</svg>
					</div>
				{/if}
			</button>
		{/each}
	{/if}
</div>
