/** @type {import('tailwindcss').Config} */
export default {
	content: ['./src/**/*.{html,js,svelte,ts}'],
	theme: {
		extend: {
			colors: {
				parchment: '#f5e6c8',
				'parchment-dark': '#e8d5a3',
				crimson: '#8b1a1a',
				'crimson-light': '#c0392b',
				gold: '#d4af37',
				'gold-light': '#f0d060',
				'stone-950': '#0a0a0a',
				'ink': '#1a0a00'
			},
			fontFamily: {
				medieval: ['Georgia', 'serif'],
				mono: ['JetBrains Mono', 'monospace']
			},
			animation: {
				'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
				'glow': 'glow 2s ease-in-out infinite alternate',
				'slide-in': 'slideIn 0.3s ease-out',
				'fade-in': 'fadeIn 0.2s ease-out',
			},
			keyframes: {
				glow: {
					'0%': { boxShadow: '0 0 5px #d4af37, 0 0 10px #d4af37' },
					'100%': { boxShadow: '0 0 10px #d4af37, 0 0 25px #d4af37, 0 0 40px #d4af3744' }
				},
				slideIn: {
					'0%': { transform: 'translateX(-20px)', opacity: '0' },
					'100%': { transform: 'translateX(0)', opacity: '1' }
				},
				fadeIn: {
					'0%': { opacity: '0', transform: 'translateY(8px)' },
					'100%': { opacity: '1', transform: 'translateY(0)' }
				}
			}
		}
	},
	plugins: []
};
