/** @type {import('tailwindcss').Config} */
export default {
    content: [
        "./index.html",
        "./src/**/*.{js,ts,jsx,tsx}",
    ],
    theme: {
        extend: {
            colors: {
                coral: {
                    DEFAULT: '#FF6B35',
                    light: '#FF8A65',
                    dark: '#E65100',
                },
                navy: {
                    DEFAULT: '#1E3A8A',
                    light: '#3B82F6',
                    dark: '#172554',
                },
                gold: {
                    DEFAULT: '#FBBF24',
                    light: '#FDE047',
                    dark: '#F59E0B',
                },
            },
            fontFamily: {
                poppins: ['Poppins', 'sans-serif'],
                inter: ['Inter', 'sans-serif'],
            },
        },
    },
    plugins: [],
}
