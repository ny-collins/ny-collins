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
    // Astro 7 defaults to 'jsx', which drops the space between a line of text and an inline element on
    // the next line (it printed "Code under theMIT License"). `true` keeps the spacing of the source.
    compressHTML: true,
    vite: {
        plugins: [tailwindcss()]
    }
});
