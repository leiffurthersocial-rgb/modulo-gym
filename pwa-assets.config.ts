import {
  defineConfig,
  minimal2023Preset,
} from '@vite-pwa/assets-generator/config';

const SPLASH = '#0A0A0B';

export default defineConfig({
  headLinkOptions: { preset: '2023' },
  preset: {
    ...minimal2023Preset,
    maskable: { ...minimal2023Preset.maskable, padding: 0, resizeOptions: { background: SPLASH } },
    apple: { ...minimal2023Preset.apple, padding: 0, resizeOptions: { background: SPLASH } },
  },
  images: ['public/icon.svg'],
});
