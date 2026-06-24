import { writable, derived, get } from 'svelte/store';

export type CombatantType = 'player' | 'monster' | 'npc';

export type Condition =
	| 'blinded' | 'charmed' | 'deafened' | 'exhaustion'
	| 'frightened' | 'grappled' | 'incapacitated' | 'invisible'
	| 'paralyzed' | 'petrified' | 'poisoned' | 'prone'
	| 'restrained' | 'stunned' | 'unconscious' | 'concentrating';

export interface Combatant {
	id: string;
	name: string;
	type: CombatantType;
	initiative: number;
	hp: number;
	maxHp: number;
	ac: number;
	speed?: number;
	conditions: Condition[];
	deathSaves?: { successes: number; failures: number };
	notes?: string;
	color?: string;
}

export interface CombatState {
	combatants: Combatant[];
	currentIndex: number;
	round: number;
	isRunning: boolean;
	turnElapsed: number;
	totalElapsed: number;
}

function generateId() {
	return Math.random().toString(36).slice(2, 10);
}

const COLORS = [
	'#e74c3c', '#e67e22', '#f1c40f', '#2ecc71',
	'#1abc9c', '#3498db', '#9b59b6', '#e91e63'
];

let colorIndex = 0;

function createCombatStore() {
	const initial: CombatState = {
		combatants: [],
		currentIndex: 0,
		round: 1,
		isRunning: false,
		turnElapsed: 0,
		totalElapsed: 0
	};

	const { subscribe, set, update } = writable<CombatState>(initial);

	let timerInterval: ReturnType<typeof setInterval> | null = null;

	function startTimer() {
		if (timerInterval) return;
		timerInterval = setInterval(() => {
			update(s => ({
				...s,
				turnElapsed: s.turnElapsed + 1,
				totalElapsed: s.totalElapsed + 1
			}));
		}, 1000);
	}

	function stopTimer() {
		if (timerInterval) {
			clearInterval(timerInterval);
			timerInterval = null;
		}
	}

	return {
		subscribe,

		addCombatant(data: Omit<Combatant, 'id' | 'conditions' | 'color'>) {
			const color = COLORS[colorIndex % COLORS.length];
			colorIndex++;
			update(s => {
				const newCombatant: Combatant = {
					...data,
					id: generateId(),
					conditions: [],
					color
				};
				const combatants = [...s.combatants, newCombatant]
					.sort((a, b) => b.initiative - a.initiative);
				return { ...s, combatants };
			});
		},

		removeCombatant(id: string) {
			update(s => {
				const idx = s.combatants.findIndex(c => c.id === id);
				const combatants = s.combatants.filter(c => c.id !== id);
				let currentIndex = s.currentIndex;
				if (idx < currentIndex) currentIndex = Math.max(0, currentIndex - 1);
				if (currentIndex >= combatants.length) currentIndex = 0;
				return { ...s, combatants, currentIndex };
			});
		},

		updateHp(id: string, delta: number) {
			update(s => ({
				...s,
				combatants: s.combatants.map(c =>
					c.id === id
						? { ...c, hp: Math.max(0, Math.min(c.maxHp, c.hp + delta)) }
						: c
				)
			}));
		},

		setHp(id: string, hp: number) {
			update(s => ({
				...s,
				combatants: s.combatants.map(c =>
					c.id === id ? { ...c, hp: Math.max(0, Math.min(c.maxHp, hp)) } : c
				)
			}));
		},

		toggleCondition(id: string, condition: Condition) {
			update(s => ({
				...s,
				combatants: s.combatants.map(c => {
					if (c.id !== id) return c;
					const has = c.conditions.includes(condition);
					return {
						...c,
						conditions: has
							? c.conditions.filter(x => x !== condition)
							: [...c.conditions, condition]
					};
				})
			}));
		},

		startCombat() {
			update(s => {
				if (s.combatants.length === 0) return s;
				return { ...s, isRunning: true, currentIndex: 0, round: 1, turnElapsed: 0, totalElapsed: 0 };
			});
			startTimer();
		},

		pauseResume() {
			const state = get({ subscribe });
			if (!state.isRunning) return;
			if (timerInterval) {
				stopTimer();
				update(s => ({ ...s, isRunning: false }));
			} else {
				update(s => ({ ...s, isRunning: true }));
				startTimer();
			}
		},

		nextTurn() {
			update(s => {
				if (s.combatants.length === 0) return s;
				const nextIndex = (s.currentIndex + 1) % s.combatants.length;
				const round = nextIndex === 0 ? s.round + 1 : s.round;
				return { ...s, currentIndex: nextIndex, round, turnElapsed: 0 };
			});
		},

		prevTurn() {
			update(s => {
				if (s.combatants.length === 0) return s;
				const prevIndex = s.currentIndex === 0
					? s.combatants.length - 1
					: s.currentIndex - 1;
				const round = s.currentIndex === 0 && s.round > 1 ? s.round - 1 : s.round;
				return { ...s, currentIndex: prevIndex, round, turnElapsed: 0 };
			});
		},

		jumpTo(index: number) {
			update(s => ({ ...s, currentIndex: index, turnElapsed: 0 }));
		},

		endCombat() {
			stopTimer();
			update(s => ({ ...s, isRunning: false, currentIndex: 0, round: 1, turnElapsed: 0, totalElapsed: 0 }));
		},

		reset() {
			stopTimer();
			colorIndex = 0;
			set(initial);
		},

		updateNotes(id: string, notes: string) {
			update(s => ({
				...s,
				combatants: s.combatants.map(c => c.id === id ? { ...c, notes } : c)
			}));
		},

		reorder(fromIndex: number, toIndex: number) {
			update(s => {
				const combatants = [...s.combatants];
				const [moved] = combatants.splice(fromIndex, 1);
				combatants.splice(toIndex, 0, moved);
				return { ...s, combatants };
			});
		}
	};
}

export const combat = createCombatStore();

export const currentCombatant = derived(combat, $c =>
	$c.combatants[$c.currentIndex] ?? null
);

export const hpPercent = (c: Combatant) =>
	c.maxHp > 0 ? Math.max(0, (c.hp / c.maxHp) * 100) : 0;

export function formatTime(seconds: number): string {
	const m = Math.floor(seconds / 60);
	const s = seconds % 60;
	return m > 0 ? `${m}:${s.toString().padStart(2, '0')}` : `${s}s`;
}

export const CONDITIONS: { id: Condition; label: string; color: string }[] = [
	{ id: 'blinded', label: 'Blind', color: '#78716c' },
	{ id: 'charmed', label: 'Charmed', color: '#ec4899' },
	{ id: 'concentrating', label: 'Conc.', color: '#8b5cf6' },
	{ id: 'deafened', label: 'Deaf', color: '#6b7280' },
	{ id: 'frightened', label: 'Frightened', color: '#f97316' },
	{ id: 'grappled', label: 'Grappled', color: '#84cc16' },
	{ id: 'incapacitated', label: 'Incap.', color: '#ef4444' },
	{ id: 'invisible', label: 'Invisible', color: '#a1a1aa' },
	{ id: 'paralyzed', label: 'Paralyzed', color: '#facc15' },
	{ id: 'petrified', label: 'Petrified', color: '#9ca3af' },
	{ id: 'poisoned', label: 'Poisoned', color: '#4ade80' },
	{ id: 'prone', label: 'Prone', color: '#b45309' },
	{ id: 'restrained', label: 'Restrained', color: '#d97706' },
	{ id: 'stunned', label: 'Stunned', color: '#f59e0b' },
	{ id: 'unconscious', label: 'Uncon.', color: '#374151' },
];
