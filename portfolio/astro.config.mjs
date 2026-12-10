import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';
import sitemap from '@astrojs/sitemap';
import svelte from '@astrojs/svelte';

export default defineConfig({
    site: 'https://portfolio.ny-collins.workers.dev',
    output: 'static',
    integrations: [sitemap(), svelte()],
    // Syntax highlighting writes inline style="" attributes, which the CSP blocks. Turn it on only
    // together with a CSP decision.
    markdown: { syntaxHighlight: false },
    vite: {
        plugins: [tailwindcss()]
    }
});
