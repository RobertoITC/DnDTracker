<script lang="ts">
	import { combat, hpPercent, CONDITIONS, type Combatant, type Condition } from '$lib/stores/combat';
	import { fly, fade } from 'svelte/transition';
	import { spring } from 'svelte/motion';

	export let combatant: Combatant;
	export let isActive: boolean = false;

	let expanded = false;
	let damageInput = '';
	let healInput = '';
	let showConditions = false;

	$: hp = combatant.hp;
	$: maxHp = combatant.maxHp;
	$: pct = hpPercent(combatant);

	$: hpColor =
		pct > 60 ? '#22c55e' :
		pct > 30 ? '#f97316' :
		pct > 0  ? '#ef4444' :
		'#374151';

	$: hpLabel =
		pct > 60 ? 'Healthy' :
		pct > 30 ? 'Injured' :
		pct > 0  ? 'Bloodied' :
		'Down';

	function applyDamage() {
		const val = parseInt(damageInput);
		if (!isNaN(val) && val > 0) {
			combat.updateHp(combatant.id, -val);
			damageInput = '';
		}
	}

	function applyHeal() {
		const val = parseInt(healInput);
		if (!isNaN(val) && val > 0) {
			combat.updateHp(combatant.id, val);
			healInput = '';
		}
	}

	function onKeyDown(e: KeyboardEvent, action: () => void) {
		if (e.key === 'Enter') action();
	}

	const typeIcon: Record<string, string> = {
		player: '⚔️',
		monster: '🐉',
		npc: '👤'
	};

	const typeBadgeColor: Record<string, string> = {
		player: 'text-blue-400 bg-blue-900/20 border-blue-800/40',
		monster: 'text-red-400 bg-red-900/20 border-red-800/40',
		npc: 'text-stone-400 bg-stone-800/40 border-stone-700/40'
	};
</script>

<div
	class="relative rounded-xl border transition-all duration-300 overflow-hidden animate-fade-in"
	class:card-active={isActive}
	class:card-stone={!isActive}
	style={isActive ? `border-color: ${combatant.color}60; box-shadow: 0 0 24px ${combatant.color}18, inset 0 0 40px ${combatant.color}06;` : ''}
>
	<!-- Active indicator stripe -->
	{#if isActive}
		<div
			class="absolute left-0 top-0 bottom-0 w-1 rounded-l-xl"
			style="background: linear-gradient(to bottom, {combatant.color}, {combatant.color}44);"
		/>
	{/if}

	<div class="p-4" class:pl-5={isActive}>
		<!-- Header row -->
		<div class="flex items-start justify-between gap-2">
			<div class="flex items-center gap-3 min-w-0">
				<!-- Initiative bubble -->
				<div
					class="flex-shrink-0 w-9 h-9 rounded-full flex items-center justify-center border text-sm font-bold"
					style="background: {combatant.color}22; border-color: {combatant.color}55; color: {combatant.color}; font-family: 'Cinzel', serif;"
				>
					{combatant.initiative}
				</div>

				<div class="min-w-0">
					<div class="flex items-center gap-2">
						<h3
							class="font-bold text-base leading-tight truncate"
							style="font-family: 'Cinzel', serif; color: {isActive ? combatant.color : '#f5e6c8'};"
						>
							{combatant.name}
						</h3>
						{#if isActive}
							<span class="text-xs px-1.5 py-0.5 rounded bg-gold/10 border border-gold/30 text-gold flex-shrink-0">
								Active
							</span>
						{/if}
					</div>
					<div class="flex items-center gap-2 mt-0.5">
						<span class="text-xs px-1.5 py-0.5 rounded border {typeBadgeColor[combatant.type]}">
							{typeIcon[combatant.type]} {combatant.type}
						</span>
						<span class="text-xs text-stone-500">{hpLabel}</span>
					</div>
				</div>
			</div>

			<!-- Stat badges -->
			<div class="flex gap-2 flex-shrink-0">
				<div class="stat-badge">
					<span class="stat-value">{combatant.ac}</span>
					<span class="stat-label">AC</span>
				</div>
				{#if combatant.speed}
					<div class="stat-badge hidden sm:flex">
						<span class="stat-value">{combatant.speed}</span>
						<span class="stat-label">ft</span>
					</div>
				{/if}
			</div>
		</div>

		<!-- HP bar -->
		<div class="mt-3">
			<div class="flex justify-between items-center mb-1.5">
				<div class="flex items-center gap-2">
					<span class="text-xs text-stone-500 uppercase tracking-wide">HP</span>
					<span class="text-sm font-semibold" style="color: {hpColor}; font-family: 'JetBrains Mono', monospace;">
						{hp}<span class="text-stone-600">/{maxHp}</span>
					</span>
				</div>
				<span class="text-xs font-medium" style="color: {hpColor};">{Math.round(pct)}%</span>
			</div>
			<div class="w-full bg-stone-800 rounded-full h-2 overflow-hidden">
				<div
					class="hp-bar rounded-full"
					style="width: {pct}%; background: linear-gradient(90deg, {hpColor}99, {hpColor}); box-shadow: 0 0 8px {hpColor}44;"
				/>
			</div>
		</div>

		<!-- Conditions -->
		{#if combatant.conditions.length > 0}
			<div class="flex flex-wrap gap-1 mt-2">
				{#each combatant.conditions as cond}
					{@const condDef = CONDITIONS.find(c => c.id === cond)}
					<button
						class="text-xs px-1.5 py-0.5 rounded border transition-all"
						style="background: {condDef?.color}22; border-color: {condDef?.color}55; color: {condDef?.color};"
						on:click={() => combat.toggleCondition(combatant.id, cond)}
						title="Remove {cond}"
					>
						{condDef?.label ?? cond} ×
					</button>
				{/each}
			</div>
		{/if}

		<!-- Quick actions -->
		<div class="mt-3 flex gap-2 items-center">
			<!-- Damage -->
			<div class="flex items-center gap-1 flex-1">
				<input
					type="number"
					min="0"
					placeholder="DMG"
					bind:value={damageInput}
					on:keydown={(e) => onKeyDown(e, applyDamage)}
					class="w-full bg-stone-800/60 border border-stone-700/50 rounded-lg px-2 py-1.5 text-sm text-red-300 placeholder-stone-600 focus:outline-none focus:border-red-700/60 focus:ring-1 focus:ring-red-800/40 text-center tabular-nums"
				/>
				<button class="btn-crimson text-xs px-2.5 py-1.5 flex-shrink-0" on:click={applyDamage}>
					<svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor">
						<path d="M6 1v10M1 6h10" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
					</svg>
				</button>
			</div>

			<div class="text-stone-700">|</div>

			<!-- Heal -->
			<div class="flex items-center gap-1 flex-1">
				<input
					type="number"
					min="0"
					placeholder="HEAL"
					bind:value={healInput}
					on:keydown={(e) => onKeyDown(e, applyHeal)}
					class="w-full bg-stone-800/60 border border-stone-700/50 rounded-lg px-2 py-1.5 text-sm text-green-400 placeholder-stone-600 focus:outline-none focus:border-green-800/60 focus:ring-1 focus:ring-green-900/40 text-center tabular-nums"
				/>
				<button
					class="text-xs px-2.5 py-1.5 flex-shrink-0 bg-green-900/20 hover:bg-green-800/30 border border-green-800/40 hover:border-green-700/60 text-green-400 rounded-lg transition-all active:scale-95"
					on:click={applyHeal}
				>
					<svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
						<path d="M6 1v10M1 6h10"/>
					</svg>
				</button>
			</div>

			<!-- Expand toggle -->
			<button
				class="btn-ghost text-xs px-2 py-1.5 flex-shrink-0"
				on:click={() => expanded = !expanded}
				title="More options"
			>
				<svg
					width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.5"
					class="transition-transform duration-200"
					style="transform: rotate({expanded ? 180 : 0}deg)"
				>
					<polyline points="2,4 7,10 12,4"/>
				</svg>
			</button>
		</div>

		<!-- Expanded section -->
		{#if expanded}
			<div class="mt-3 pt-3 border-t border-stone-700/40 space-y-3" transition:fly={{ y: -8, duration: 200 }}>
				<!-- Conditions picker -->
				<div>
					<p class="text-xs text-stone-500 uppercase tracking-wide mb-2">Conditions</p>
					<div class="flex flex-wrap gap-1">
						{#each CONDITIONS as cond}
							<button
								class="text-xs px-1.5 py-0.5 rounded border transition-all"
								style="
									background: {combatant.conditions.includes(cond.id) ? cond.color + '33' : 'transparent'};
									border-color: {combatant.conditions.includes(cond.id) ? cond.color + '88' : '#44403c55'};
									color: {combatant.conditions.includes(cond.id) ? cond.color : '#78716c'};
								"
								on:click={() => combat.toggleCondition(combatant.id, cond.id)}
							>
								{cond.label}
							</button>
						{/each}
					</div>
				</div>

				<!-- Notes -->
				<div>
					<p class="text-xs text-stone-500 uppercase tracking-wide mb-1">Notes</p>
					<textarea
						class="w-full bg-stone-800/40 border border-stone-700/40 rounded-lg px-3 py-2 text-sm text-stone-300 placeholder-stone-600 focus:outline-none focus:border-stone-600 resize-none"
						rows="2"
						placeholder="Concentration spell, lair actions..."
						value={combatant.notes ?? ''}
						on:input={(e) => combat.updateNotes(combatant.id, e.currentTarget.value)}
					/>
				</div>

				<!-- Remove -->
				<button
					class="w-full text-xs text-stone-600 hover:text-red-400 transition-colors py-1"
					on:click={() => combat.removeCombatant(combatant.id)}
				>
					Remove from combat
				</button>
			</div>
		{/if}
	</div>
</div>
