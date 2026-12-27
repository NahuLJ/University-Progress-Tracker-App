import type { Config } from 'tailwindcss';

export default {
    content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
    theme: {
        extend: {
            colors: {
                bg: {
                    page: '#0B0E14',
                    surface: '#141B26',
                    'surface-secondary': '#1C2533',
                    sidebar: '#0E131C',
                },
                text: {
                    default: '#ECE9E2',
                    muted: '#8492A6',
                    subtle: '#B4BECC',
                },
                accent: {
                    primary: '#4F46E5',
                    hover: '#4338CA',
                    foreground: '#FFFFFF',
                    text: '#A5B4FC',
                    cyan: '#38BDF8',
                },
                status: {
                    success: '#34D399',
                    warning: '#FBBF24',
                    danger: '#F87171',
                    neutral: '#8B97A8',
                    locked: '#64748B',
                    celeste: '#38BDF8',
                },
                hairline: 'rgba(180,190,204,0.10)',
                'hairline-subtle': 'rgba(180,190,204,0.07)',
            },
            fontFamily: {
                sans: ['"IBM Plex Sans"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
                serif: ['"IBM Plex Serif"', 'Georgia', 'serif'],
                mono: ['"IBM Plex Mono"', 'ui-monospace', 'monospace'],
            },
            fontSize: {
                base: '16px',
            },
            borderRadius: {
                card: '0.625rem',
                control: '0.375rem',
                badge: '0.25rem',
            },
            keyframes: {
                fadeIn: {
                    '0%': { opacity: '0' },
                    '100%': { opacity: '1' },
                },
            },
            animation: {
                'fade-in': 'fadeIn 0.2s ease-out',
            },
        },
    },
    plugins: [],
} satisfies Config;
