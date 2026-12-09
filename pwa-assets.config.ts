import { defineConfig, minimal2023Preset } from '@vite-pwa/assets-generator/config';

// Match the start screen behind the artwork on opaque home-screen icons.
const background = '#ECEBF3';

export default defineConfig({
  headLinkOptions: { preset: '2023' },
  preset: {
    ...minimal2023Preset,
    maskable: { ...minimal2023Preset.maskable, resizeOptions: { background } },
    apple: { ...minimal2023Preset.apple, resizeOptions: { background } },
  },
  images: ['public/icon.svg'],
});
