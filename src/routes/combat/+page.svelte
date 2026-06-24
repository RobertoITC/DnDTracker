<script lang="ts">
	import { combat, currentCombatant } from '$lib/stores/combat';
	import TurnTimer from '$lib/components/TurnTimer.svelte';
	import TurnQueue from '$lib/components/TurnQueue.svelte';
	import CombatantCard from '$lib/components/CombatantCard.svelte';
	import AddCombatantModal from '$lib/components/AddCombatantModal.svelte';
	import { flip } from 'svelte/animate';
	import { fade } from 'svelte/transition';

	let showAddModal = false;
	let activeTab: 'cards' | 'queue' = 'cards';

	$: combatants = $combat.combatants;
	$: currentIndex = $combat.currentIndex;
	$: isRunning = $combat.isRunning;
	$: round = $combat.round;
</script>

<svelte:head>
	<title>DnD Combat Tracker</title>
</svelte:head>

<div class="min-h-screen flex flex-col">
	<!-- Header -->
	<header class="sticky top-0 z-40 border-b border-stone-800/60 bg-stone-950/90 backdrop-blur-md">
		<div class="max-w-2xl mx-auto px-4 py-3 flex items-center justify-between">
			<div class="flex items-center gap-2.5">
				<a href="/" class="text-stone-600 hover:text-stone-400 transition-colors mr-1" title="Player Timer">
					<svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round">
						<line x1="14" y1="9" x2="4" y2="9"/>
						<polyline points="7,6 4,9 7,12"/>
					</svg>
				</a>
				<span class="text-xl">⚔️</span>
				<div>
					<h1 class="text-base font-bold leading-tight" style="font-family: 'Cinzel', serif; color: #d4af37;">
						Combat Tracker
					</h1>
					{#if isRunning}
						<p class="text-xs text-stone-500">
							Round {round} · {combatants.length} combatants
						</p>
					{:else}
						<p class="text-xs text-stone-600">D&D 5e</p>
					{/if}
				</div>
			</div>

			<div class="flex items-center gap-2">
				{#if combatants.length > 0}
					<button
						class="btn-crimson text-xs px-3 py-1.5"
						on:click={() => combat.reset()}
					>
						Reset
					</button>
				{/if}
				<button
					class="btn-gold text-sm px-4 py-2 flex items-center gap-1.5"
					on:click={() => (showAddModal = true)}
				>
					<svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
						<line x1="6" y1="1" x2="6" y2="11"/><line x1="1" y1="6" x2="11" y2="6"/>
					</svg>
					Add
				</button>
			</div>
		</div>
	</header>

	<main class="flex-1 max-w-2xl mx-auto w-full px-4 pb-24">
		<!-- Timer section -->
		<section class="py-6 flex justify-center">
			<div class="card-stone p-5 w-full max-w-sm">
				<TurnTimer />
			</div>
		</section>

		{#if combatants.length > 0}
			<!-- Tabs -->
			<div class="flex gap-1 bg-stone-900/50 p-1 rounded-xl border border-stone-800/40 mb-4">
				<button
					class="flex-1 py-2 rounded-lg text-sm font-medium transition-all duration-200"
					class:bg-stone-700={activeTab === 'cards'}
					class:text-parchment={activeTab === 'cards'}
					class:text-stone-500={activeTab !== 'cards'}
					on:click={() => (activeTab = 'cards')}
				>
					Stat Cards
				</button>
				<button
					class="flex-1 py-2 rounded-lg text-sm font-medium transition-all duration-200"
					class:bg-stone-700={activeTab === 'queue'}
					class:text-parchment={activeTab === 'queue'}
					class:text-stone-500={activeTab !== 'queue'}
					on:click={() => (activeTab = 'queue')}
				>
					Initiative Order
				</button>
			</div>

			{#if activeTab === 'cards'}
				<!-- Active combatant always first (big card) -->
				{#if isRunning && $currentCombatant}
					<div class="mb-4" transition:fade={{ duration: 200 }}>
						<p class="text-xs text-stone-600 uppercase tracking-widest mb-2 flex items-center gap-2">
							<span style="color: #d4af37;">▶</span> Active Turn
						</p>
						<CombatantCard
							combatant={$currentCombatant}
							isActive={true}
						/>
					</div>

					{#if combatants.filter((_, i) => i !== currentIndex).length > 0}
						<div class="divider-rune mb-3">Up Next</div>
					{/if}
				{/if}

				<!-- Rest of combatants -->
				{@const restCombatants = isRunning
					? combatants.filter((_, i) => i !== currentIndex)
					: combatants}
				<div class="space-y-3">
					{#each restCombatants as combatant (combatant.id)}
						<div animate:flip={{ duration: 300 }} transition:fade={{ duration: 150 }}>
							<CombatantCard {combatant} isActive={false} />
						</div>
					{/each}
				</div>

			{:else}
				<!-- Queue tab -->
				<div class="card-stone p-4">
					<TurnQueue />
				</div>
			{/if}
		{:else}
			<!-- Empty state -->
			<div class="text-center py-16 px-4">
				<div class="text-6xl mb-4">🐉</div>
				<h2 class="text-xl font-bold text-parchment mb-2" style="font-family: 'Cinzel', serif;">
					No Battle Yet
				</h2>
				<p class="text-stone-500 text-sm max-w-xs mx-auto mb-6">
					Add players and monsters to begin tracking initiative, HP, and turn order.
				</p>
				<button
					class="btn-gold px-6 py-3 text-base"
					style="font-family: 'Cinzel', serif;"
					on:click={() => (showAddModal = true)}
				>
					Begin Combat
				</button>
			</div>
		{/if}
	</main>
</div>

<!-- Add combatant modal -->
{#if showAddModal}
	<AddCombatantModal on:close={() => (showAddModal = false)} />
{/if}
