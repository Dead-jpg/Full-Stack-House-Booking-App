import { useState, useEffect } from 'react';
export function useTheme() {
    const [theme, setTheme] = useState(() => {
        if (typeof window !== 'undefined') {
            const saved = localStorage.getItem('wayfound-theme');
            if (saved)
                return saved;
            return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
        }
        return 'light';
    });
    useEffect(() => {
        const root = document.documentElement;
        if (theme === 'dark') {
            root.classList.add('dark');
        }
        else {
            root.classList.remove('dark');
        }
        localStorage.setItem('wayfound-theme', theme);
    }, [theme]);
    const toggleTheme = () => {
        setTheme(prev => {
            const next = prev === 'light' ? 'dark' : 'light';
            const root = document.documentElement;
            if (next === 'dark') {
                root.classList.add('dark');
            }
            else {
                root.classList.remove('dark');
            }
            localStorage.setItem('wayfound-theme', next);
            return next;
        });
    };
    return { theme, setTheme, toggleTheme };
}
