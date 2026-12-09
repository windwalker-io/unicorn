import ui from '@nuxt/ui/vite';
import vuePlugin from '@vitejs/plugin-vue';
import { resolve, basename, relative } from 'node:path';
import { rimraf } from 'rimraf';
import treeShakeable from 'rollup-plugin-tree-shakeable';
import { defineConfig } from 'vite';
import dts from 'unplugin-dts/vite';

export default defineConfig(({ mode }) => {
  const src = resolve('./src').replace(/\\/g, '/');

  return {
    optimizeDeps: {
      // Nuxt UI loads some editor extensions lazily. Keep their ProseMirror imports
      // on the same module instances as those already bundled by Vite.
      include: ['prosemirror-model', 'prosemirror-state', 'prosemirror-view'],
    },
    resolve: {
      alias: {
        // '@': resolve('./src'),
      }
    },
    build: {
      lib: {
        entry: 'src/unicorn.ts',
        name: 'unicorn',
        formats: ['es'],
      },
      rollupOptions: {
        // Do not use `build.watch` for this: any non-null value turns a plain build into watch mode.
        // dts / clear-files write into dist during a build; watching it causes endless rebuilds.
        watch: { exclude: ['dist/**', '**/dist/**'] },
        // preserveEntrySignatures: 'strict',
        // input: {
        //   unicorn: 'src/unicorn/unicorn.ts',
        // },
        output: {
          format: 'es',
          entryFileNames: 'unicorn.js',
          chunkFileNames(chunkInfo) {
            // if (chunkInfo.facadeModuleId && chunkInfo.facadeModuleId.includes('/module/')) {
            //   const relPath = chunkInfo.facadeModuleId.replace(src + '/', '');
            //   const dir = relPath.split('/').slice(0, -1).join('/');
            //   const filename = basename(relPath, '.ts');
            //
            //   return `${dir}/${filename}.js`;
            // }

            return 'chunks/[name].js';
          },
          // assetFileNames: 'assets/[name][extname]',
          // preserveModules: true,
          // preserveModulesRoot: 'src/unicorn',
          // manualChunks(id) {
          //   if (!/node_modules/.test(id)) {
          //     const chunk = relative(process.cwd() + '/src/', id).replace(/\\/g, '/');
          //     if (chunk.startsWith('.')) {
          //       return undefined;
          //     }
          //
          //     if (chunk.includes('ts-mixer')) {
          //       return 'ts-mixer';
          //     }
          //
          //     // Remove any extension
          //     return chunk.replace(/\.[^/.]+$/, '');
          //   }
          // }
        },
        external: [
          'node:crypto',
          /^@unicorn\/.*/,
          'dayjs',
          'flatpickr',
          'bootstrap',
          'sortablejs',
          '@asika32764/vue-animate',
          // Rollup string externals are exact match, use RegExp for subpaths
          /^@lyrasoft\/ts-toolkit(\/.*)?$/,
          'alpinejs',
          /^cropperjs(\/.*)?$/,
          'tinymce',
          /^@windwalker-io\/unicorn-next\/.*/,
          // /^@tiptap\/.*/,
          'bootstrap',
          'vue',
          'vue-draggable-plus',
          'vue-multi-uploader',
          'web-directive',
          'bigint-toolkit',
          'axios',
        ]
      },
      outDir: 'dist',
      emptyOutDir: false,
      sourcemap: true,
      minify: false,
    },
    plugins: [
      treeShakeable(),
      ui({
        dts: false,
        // The editor runs without vue-router; use the router-less Link so Buttons do not inject a missing route.
        router: false,
        // Scan Vue and TS sources for `i-lucide-*` names (TS toolbar definitions are not scanned by default).
        icon: {
          clientBundle: {
            scan: { globInclude: ['**/*.{vue,ts}'] },
          },
        },
      }),
      vuePlugin({
        features: {
          prodDevtools: true,
        }
      }),
      dts({
        // entryRoot: './src/unicorn/unicorn.ts',
        insertTypesEntry: true,
        outDirs: 'dist',
        tsconfigPath: resolve('./tsconfig.json'),
        bundleTypes: true,
        // rollupTypes: true
      }),
      {
        name: 'clear-files',
        generateBundle() {
          rimraf.sync('./dist/**/*.js', { glob: true });
          rimraf.sync('./dist/**/*.ts', { glob: true });
        }
      }
    ]
  };
});
