import type { Plugin } from 'vite';
import { insertAfterCharset } from './preload.ts';

/** <link rel="preload"> tags for font files (paths as emitted by the build, without a slash). */
export function fontPreloadTags(files: string[]): string {
  return files
    .map((file) => `<link rel="preload" as="font" type="font/woff2" crossorigin href="/${file}">`)
    .join('\n    ');
}

/**
 * Starts downloading the fonts together with the script instead of after the first render
 * (the browser only learns which font files it needs once the page already uses them).
 * Lists the .woff2 files of the build (Latin and Cyrillic subsets), except the condensed font:
 * only the home page uses it, so scripts/prerender.mjs adds its preload to that page alone.
 */
export function preloadFonts(): Plugin {
  return {
    name: 'preload-fonts',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler(html, ctx) {
        const files = Object.keys(ctx.bundle ?? {}).filter(
          (file) => file.endsWith('.woff2') && !file.includes('sofia-sans'),
        );
        return files.length ? insertAfterCharset(html, fontPreloadTags(files)) : html;
      },
    },
  };
}
