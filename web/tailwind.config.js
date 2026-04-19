/** @type {import('tailwindcss').Config} */
export default {
    content: [
        "./index.html",
        "./src/**/*.{js,ts,jsx,tsx}",
    ],
    theme: {
        extend: {
            colors: {
                primary: {
                    light: '#6366f1',
                    DEFAULT: '#4f46e5',
                    dark: '#4338ca',
                },
                secondary: {
                    light: '#0ea5e9',
                    DEFAULT: '#0284c7',
                    dark: '#0369a1',
                },
                neutral: {
                    50: '#f9fafb',
                    100: '#f3f4f6',
                    200: '#e5e7eb',
                    800: '#1f2937',
                    900: '#111827',
                }
            },
            fontSize: {
                'display-2xl': ['5rem', { lineHeight: '1', fontWeight: '700', letterSpacing: '-0.02em' }],
                'display-xl': ['3.75rem', { lineHeight: '1.1', fontWeight: '700', letterSpacing: '-0.02em' }],
                'display-lg': ['3rem', { lineHeight: '1.1', fontWeight: '600', letterSpacing: '-0.01em' }],
                'heading-xl': ['2.25rem', { lineHeight: '1.2', fontWeight: '600' }],
                'heading-lg': ['1.875rem', { lineHeight: '1.3', fontWeight: '600' }],
                'heading': ['1.5rem', { lineHeight: '1.4', fontWeight: '600' }],
                'body-lg': ['1.125rem', { lineHeight: '1.7', fontWeight: '400' }],
                'body': ['1rem', { lineHeight: '1.6', fontWeight: '400' }],
                'body-sm': ['0.875rem', { lineHeight: '1.5', fontWeight: '400' }],
                'caption': ['0.75rem', { lineHeight: '1.4', fontWeight: '500', letterSpacing: '0.05em' }],
                'price-hero': ['2.5rem', { lineHeight: '1', fontWeight: '700' }],
                'price': ['1.75rem', { lineHeight: '1.2', fontWeight: '700' }],
            },
            fontFamily: {
                // Rounded, modern global font
                sans: ['Poppins', 'ui-sans-serif', 'system-ui', 'Segoe UI', 'Roboto', 'Arial', 'sans-serif'],
                display: ['Poppins', 'ui-sans-serif', 'system-ui', 'Segoe UI', 'Roboto', 'Arial', 'sans-serif'],
                accent: ['Poppins', 'ui-sans-serif', 'system-ui', 'Segoe UI', 'Roboto', 'Arial', 'sans-serif'],
            },
            animation: {
                'pulse-slow': 'pulse 4s cubic-bezier(0.4, 0, 0.6, 1) infinite',
                'gradient': 'gradient 8s ease infinite',
                'mesh': 'mesh-animation 15s ease infinite',
                'holo': 'rotate-gradient 3s linear infinite',
                'blob': 'blob 7s infinite',
            },
            keyframes: {
                gradient: {
                    '0%, 100%': { backgroundPosition: '0% 50%' },
                    '50%': { backgroundPosition: '100% 50%' },
                },
                blob: {
                    '0%': { transform: 'translate(0px, 0px) scale(1)' },
                    '33%': { transform: 'translate(30px, -50px) scale(1.1)' },
                    '66%': { transform: 'translate(-20px, 20px) scale(0.9)' },
                    '100%': { transform: 'translate(0px, 0px) scale(1)' },
                }
            }
        },
    },
    plugins: [],
}
