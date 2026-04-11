import adapter from '@sveltejs/adapter-static';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';

/** @type {import('@sveltejs/kit').Config} */
const config = {
  preprocess: vitePreprocess(),
  kit: {
    adapter: adapter({
      fallback: 'index.html',
    }),
    alias: {
      $color: './src/lib/color',
      $core: './src/lib/core',
      $components: './src/lib/components',
      $algorithms: './src/lib/algorithms',
    },
  },
};

export default config;
