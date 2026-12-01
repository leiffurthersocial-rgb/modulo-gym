import {
  defineConfig,
  minimal2023Preset,
  createAppleSplashScreens,
} from '@vite-pwa/assets-generator/config';

const SPLASH = '#0B0B0C';

export default defineConfig({
  headLinkOptions: { preset: '2023' },
  preset: {
    ...minimal2023Preset,
    maskable: { ...minimal2023Preset.maskable, padding: 0, resizeOptions: { background: SPLASH } },
    apple: { ...minimal2023Preset.apple, padding: 0, resizeOptions: { background: SPLASH } },
    appleSplashScreens: createAppleSplashScreens(
      {
        padding: 0.55,
        resizeOptions: { background: SPLASH, fit: 'contain' },
        linkMediaOptions: { log: true, addMediaScreen: true, basePath: '/', xhtml: false },
        png: { compressionLevel: 9, quality: 70 },
        name: (landscape, size, dark) =>
          `splash/apple-splash-${landscape ? 'landscape' : 'portrait'}-${dark ? 'dark-' : ''}${size.width}x${size.height}.png`,
      },
      [
        'iPad Pro 12.9"', 'iPad Pro 11"', 'iPad Air 10.9"', 'iPad Air 11"', 'iPad 11"', 'iPad 10.2"', 'iPad mini 8.3"',
        'iPhone 17 Pro Max', 'iPhone 17 Pro', 'iPhone 17', 'iPhone Air', 'iPhone 16 Pro Max', 'iPhone 16 Pro', 'iPhone 16 Plus', 'iPhone 16', 'iPhone 16e',
        'iPhone 14 Plus', 'iPhone 14', 'iPhone 13 mini', 'iPhone 8',
      ],
    ),
  },
  images: ['public/icon.svg'],
});
