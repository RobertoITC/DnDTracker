<script lang="ts">
	export let topSandY: number;  // 27=full → 147=empty
	export let botSandY: number;  // 273=empty → 153=full
	export let isRunning: boolean = false;
	export let urgency: 'normal' | 'warn' | 'danger' = 'normal';

	// ── Geometry constants (must match clip paths) ──────────────────
	const T_TOP = 27, T_NECK = 147, B_NECK = 153, B_BOT = 273;
	const RANGE = 120; // T_NECK-T_TOP = B_BOT-B_NECK

	// Top sand: surface descends as topSandY goes 27→147
	$: topT     = Math.max(0, Math.min(1, (topSandY - T_TOP) / RANGE));
	$: tLeft    = 22 + 74 * topT;
	$: tRight   = 178 - 74 * topT;
	// Funnel dip: centre dips as sand drains through neck
	$: funDip   = Math.max(0, Math.min((topSandY - T_TOP) * 0.065, T_NECK - topSandY - 1, 10));

	// Bottom sand: surface rises as botSandY goes 273→153
	$: botT     = Math.max(0, Math.min(1, (B_BOT - botSandY) / RANGE));
	$: bLeft    = 22 + 74 * botT;
	$: bRight   = 178 - 74 * botT;
	// Dome/pile height proportional to width of surface
	$: pileH    = Math.max(1, (bRight - bLeft) * 0.13);
	$: pileRx   = Math.max(1, (bRight - bLeft) / 2);

	// ── Urgency colours ─────────────────────────────────────────────
	$: sandHi = urgency === 'danger' ? '#fca5a5' : urgency === 'warn' ? '#fdba74' : '#fde68a';
	$: sandLo = urgency === 'danger' ? '#7f1d1d' : urgency === 'warn' ? '#7c2d12' : '#78350f';
	$: glowC  = urgency === 'danger' ? 'rgba(239,68,68,0.6)'  : urgency === 'warn' ? 'rgba(249,115,22,0.5)' : 'rgba(212,175,55,0.45)';

	// Particle stream: more + faster at higher urgency
	$: numP  = urgency === 'danger' ? 5 : urgency === 'warn' ? 4 : 3;
	$: pDur  = urgency === 'danger' ? 0.28 : urgency === 'warn' ? 0.36 : 0.46;
</script>

<svg viewBox="0 0 200 300" xmlns="http://www.w3.org/2000/svg" class="w-full" role="img" aria-label="Sandglass timer">
<defs>
	<!-- Sand gradients -->
	<linearGradient id="sg-t" x1="0" y1="0" x2="0" y2="1">
		<stop offset="0%"   stop-color={sandHi}/>
		<stop offset="100%" stop-color={sandLo}/>
	</linearGradient>
	<linearGradient id="sg-b" x1="0" y1="0" x2="0" y2="1">
		<stop offset="0%"   stop-color={sandHi} stop-opacity="0.9"/>
		<stop offset="100%" stop-color={sandLo}/>
	</linearGradient>

	<!-- Frame gradient (brass) -->
	<linearGradient id="fr-h" x1="0" y1="0" x2="1" y2="0">
		<stop offset="0%"   stop-color="#150900"/>
		<stop offset="15%"  stop-color="#7c4d08"/>
		<stop offset="42%"  stop-color="#e8c84a"/>
		<stop offset="58%"  stop-color="#e8c84a"/>
		<stop offset="85%"  stop-color="#7c4d08"/>
		<stop offset="100%" stop-color="#150900"/>
	</linearGradient>
	<!-- Frame bevel shadow -->
	<linearGradient id="fr-v" x1="0" y1="0" x2="0" y2="1">
		<stop offset="0%"   stop-color="rgba(0,0,0,0.5)"/>
		<stop offset="35%"  stop-color="rgba(0,0,0,0)"/>
		<stop offset="65%"  stop-color="rgba(0,0,0,0)"/>
		<stop offset="100%" stop-color="rgba(0,0,0,0.45)"/>
	</linearGradient>

	<!-- Pillar gradient (thin side posts) -->
	<linearGradient id="pl-h" x1="0" y1="0" x2="1" y2="0">
		<stop offset="0%"   stop-color="#2a1500"/>
		<stop offset="40%"  stop-color="#c89820"/>
		<stop offset="100%" stop-color="#2a1500"/>
	</linearGradient>

	<!-- Glass: blue-silver tint -->
	<linearGradient id="gl-t" x1="0" y1="0" x2="1" y2="0">
		<stop offset="0%"   stop-color="rgba(100,140,255,0.09)"/>
		<stop offset="50%"  stop-color="rgba(200,225,255,0.02)"/>
		<stop offset="100%" stop-color="rgba(80,120,240,0.10)"/>
	</linearGradient>
	<!-- Glass: left primary sheen -->
	<linearGradient id="gl-sl" x1="0" y1="0" x2="1" y2="0">
		<stop offset="0%"   stop-color="rgba(255,255,255,0.30)"/>
		<stop offset="8%"   stop-color="rgba(255,255,255,0.10)"/>
		<stop offset="22%"  stop-color="rgba(255,255,255,0.02)"/>
		<stop offset="100%" stop-color="rgba(255,255,255,0)"/>
	</linearGradient>
	<!-- Glass: right micro-sheen -->
	<linearGradient id="gl-sr" x1="1" y1="0" x2="0" y2="0">
		<stop offset="0%"   stop-color="rgba(255,255,255,0.16)"/>
		<stop offset="7%"   stop-color="rgba(255,255,255,0.04)"/>
		<stop offset="100%" stop-color="rgba(255,255,255,0)"/>
	</linearGradient>
	<!-- Glass: inner top/bottom shadow (depth) -->
	<linearGradient id="gl-is" x1="0" y1="0" x2="0" y2="1">
		<stop offset="0%"   stop-color="rgba(0,0,0,0.45)"/>
		<stop offset="22%"  stop-color="rgba(0,0,0,0)"/>
		<stop offset="78%"  stop-color="rgba(0,0,0,0)"/>
		<stop offset="100%" stop-color="rgba(0,0,0,0.40)"/>
	</linearGradient>

	<!-- Neck glow radial -->
	<radialGradient id="ng" cx="50%" cy="50%" r="50%">
		<stop offset="0%"   stop-color={glowC}/>
		<stop offset="100%" stop-color="rgba(0,0,0,0)"/>
	</radialGradient>

	<!-- Clip paths -->
	<clipPath id="cp-t">
		<polygon points="22,27 178,27 104,147 96,147"/>
	</clipPath>
	<clipPath id="cp-b">
		<polygon points="96,153 104,153 178,273 22,273"/>
	</clipPath>
</defs>

<!-- ══ SIDE PILLARS (behind glass) ══════════════════════════════ -->
<rect x="13"  y="27"  width="5" height="246" fill="url(#pl-h)" opacity="0.7"/>
<rect x="182" y="27"  width="5" height="246" fill="url(#pl-h)" opacity="0.7"/>
<!-- Pillar highlight lines -->
<line x1="15"  y1="30"  x2="15"  y2="270" stroke="rgba(255,220,80,0.25)" stroke-width="0.6"/>
<line x1="184" y1="30"  x2="184" y2="270" stroke="rgba(255,220,80,0.25)" stroke-width="0.6"/>

<!-- ══ GLASS BODIES ══════════════════════════════════════════════ -->
<polygon points="22,27 178,27 104,147 96,147"  fill="rgba(4,2,12,0.90)"/>
<polygon points="96,153 104,153 178,273 22,273" fill="rgba(4,2,12,0.90)"/>

<!-- ══ TOP SAND — funnel surface ═════════════════════════════════ -->
<path
	d="M {tLeft},{topSandY} Q 100,{topSandY + funDip} {tRight},{topSandY} L {tRight},180 L {tLeft},180 Z"
	clip-path="url(#cp-t)"
	fill="url(#sg-t)"
/>

<!-- ══ BOTTOM SAND — flat base + elliptical dome ════════════════ -->
<rect x="0" y={botSandY} width="200" height="150" clip-path="url(#cp-b)" fill="url(#sg-b)"/>
<path
	d="M {bLeft},{botSandY} A {pileRx},{pileH} 0 0,0 {bRight},{botSandY} Z"
	clip-path="url(#cp-b)"
	fill={sandHi}
	opacity="0.65"
/>

<!-- ══ FALLING SAND PARTICLES ════════════════════════════════════ -->
{#if isRunning}
	{#each Array.from({length: numP}, (_, i) => i) as i}
		<circle cx={97 + i * 1.8} cy={T_NECK} r={2 - i * 0.2} fill={sandHi}>
			<animate
				attributeName="cy"
				values="{T_NECK - 3};{B_NECK + 3}"
				dur="{pDur}s"
				repeatCount="indefinite"
				begin="{((i * pDur) / numP).toFixed(3)}s"
			/>
			<animate
				attributeName="opacity"
				values="1;0.05"
				dur="{pDur}s"
				repeatCount="indefinite"
				begin="{((i * pDur) / numP).toFixed(3)}s"
			/>
		</circle>
	{/each}
{/if}

<!-- ══ NECK GLOW (active / urgent) ══════════════════════════════ -->
{#if isRunning}
	<ellipse cx="100" cy="150" rx="32" ry="18" fill="url(#ng)" opacity="0.9"/>
{/if}

<!-- ══ GLASS OVERLAYS ════════════════════════════════════════════ -->
<polygon points="22,27 178,27 104,147 96,147"  fill="url(#gl-t)"/>
<polygon points="96,153 104,153 178,273 22,273" fill="url(#gl-t)"/>
<polygon points="22,27 178,27 104,147 96,147"  fill="url(#gl-sl)"/>
<polygon points="96,153 104,153 178,273 22,273" fill="url(#gl-sl)"/>
<polygon points="22,27 178,27 104,147 96,147"  fill="url(#gl-sr)"/>
<polygon points="96,153 104,153 178,273 22,273" fill="url(#gl-sr)"/>
<polygon points="22,27 178,27 104,147 96,147"  fill="url(#gl-is)"/>
<polygon points="96,153 104,153 178,273 22,273" fill="url(#gl-is)"/>

<!-- ══ GLASS BORDERS ══════════════════════════════════════════════ -->
<polygon points="22,27 178,27 104,147 96,147"
	fill="none" stroke="rgba(212,175,55,0.55)" stroke-width="1.5" stroke-linejoin="round"/>
<polygon points="96,153 104,153 178,273 22,273"
	fill="none" stroke="rgba(212,175,55,0.55)" stroke-width="1.5" stroke-linejoin="round"/>
<line x1="96"  y1="147" x2="96"  y2="153" stroke="rgba(212,175,55,0.55)" stroke-width="1.5"/>
<line x1="104" y1="147" x2="104" y2="153" stroke="rgba(212,175,55,0.55)" stroke-width="1.5"/>

<!-- ══ FRAME CAPS ═════════════════════════════════════════════════ -->
<!-- Top cap -->
<rect x="11" y="5"   width="178" height="22" rx="7" fill="url(#fr-h)"/>
<rect x="11" y="5"   width="178" height="22" rx="7" fill="url(#fr-v)"/>
<line x1="22" y1="10"  x2="178" y2="10"  stroke="rgba(255,245,140,0.28)" stroke-width="0.8"/>
<line x1="22" y1="23"  x2="178" y2="23"  stroke="rgba(0,0,0,0.40)"       stroke-width="0.7"/>
<!-- Engraving ticks -->
{#each [40,70,130,160] as x}
	<line x1={x} y1="8" x2={x} y2="24" stroke="rgba(255,240,100,0.14)" stroke-width="0.6"/>
{/each}

<!-- Bottom cap -->
<rect x="11" y="273" width="178" height="22" rx="7" fill="url(#fr-h)"/>
<rect x="11" y="273" width="178" height="22" rx="7" fill="url(#fr-v)"/>
<line x1="22" y1="278" x2="178" y2="278" stroke="rgba(255,245,140,0.28)" stroke-width="0.8"/>
<line x1="22" y1="291" x2="178" y2="291" stroke="rgba(0,0,0,0.40)"       stroke-width="0.7"/>
{#each [40,70,130,160] as x}
	<line x1={x} y1="276" x2={x} y2="292" stroke="rgba(255,240,100,0.14)" stroke-width="0.6"/>
{/each}

<!-- Rivets -->
{#each [[25,16],[175,16],[25,284],[175,284]] as [cx,cy]}
	<circle {cx} {cy} r="4.5" fill="#0a0600" stroke="rgba(212,175,55,0.95)" stroke-width="1.4"/>
	<circle cx={cx-1} cy={cy-1} r="1.5" fill="rgba(255,245,150,0.7)"/>
{/each}

<!-- Centre cap emblem (top) -->
<circle cx="100" cy="16"  r="5.5" fill="rgba(0,0,0,0.5)" stroke="rgba(212,175,55,0.5)" stroke-width="1"/>
<line x1="100" y1="11.5" x2="100" y2="20.5" stroke="rgba(212,175,55,0.55)" stroke-width="0.9"/>
<line x1="95.5" y1="16"  x2="104.5" y2="16"  stroke="rgba(212,175,55,0.55)" stroke-width="0.9"/>
<!-- Centre cap emblem (bottom) -->
<circle cx="100" cy="284" r="5.5" fill="rgba(0,0,0,0.5)" stroke="rgba(212,175,55,0.5)" stroke-width="1"/>
<line x1="100" y1="279.5" x2="100" y2="288.5" stroke="rgba(212,175,55,0.55)" stroke-width="0.9"/>
<line x1="95.5" y1="284"  x2="104.5" y2="284"  stroke="rgba(212,175,55,0.55)" stroke-width="0.9"/>

<!-- ══ NECK RING ORNAMENT ══════════════════════════════════════════ -->
<ellipse cx="100" cy="150" rx="11"  ry="5.5"
	fill="rgba(0,0,0,0.65)" stroke="rgba(212,175,55,0.70)" stroke-width="1.8"/>
<ellipse cx="100" cy="149" rx="4.5" ry="2"
	fill="rgba(212,175,55,0.22)" stroke="rgba(212,175,55,0.40)" stroke-width="0.6"/>
</svg>
