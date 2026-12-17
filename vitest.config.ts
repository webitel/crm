// temporary: verifies the coverage report from reusable-workflows@v2 (do not merge)
import vue from '@vitejs/plugin-vue';
import { resolve } from 'path';
import { defineConfig } from 'vitest/config';

export default defineConfig({
	resolve: {
		dedupe: [
			'vue',
			'@vue/compat',
			'zod',
			'pinia',
			'vidstack',
		],
	},
	plugins: [
		vue({
			template: {
				compilerOptions: {
					compatConfig: {
						MODE: 2,
					},
					isCustomElement: (tag) => tag.startsWith('media-'),
				},
			},
		}),
	],
	test: {
		globals: true,
		hookTimeout: 30000,
		testTimeout: 30000,
		alias: {
			vue: 'vue',
			'@aliasedDeps/api-services/axios': resolve(
				__dirname,
				'tests/mocks/axios-instance.js',
			),
			'lodash/fp': 'lodash-es',
			lodash: 'lodash-es',
		},
		server: {
			deps: {
				inline: [
					'@webitel/ui-sdk',
					'@webitel/ui-datalist',
					'@webitel/api-services',
				],
			},
		},
		coverage: {
			// enabled via `npm run test:unit:ci` (--coverage), not by default
			enabled: false,
			provider: 'v8',
			reporter: [
				'text-summary',
				'json-summary',
				'json',
			],
			reportsDirectory: 'coverage',
			reportOnFailure: true,
			// without `include` Vitest only reports files imported by tests,
			// so untested files would be invisible instead of 0%
			include: [
				'src/**/*.{js,ts,vue}',
			],
			exclude: [
				'**/*.d.ts',
				'**/*.{test,spec,config}.*',
				'**/{__tests__,tests,test,e2e,gen,gen-wire,locale}/**',
			],
		},
		environment: 'happy-dom',
		setupFiles: [
			'./tests/config/config.js',
		],
	},
});
