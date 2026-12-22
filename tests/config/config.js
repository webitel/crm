import { config } from '@vue/test-utils';
import axiosMock from '@webitel/ui-sdk/src/tests/mocks/axiosMock'; // import instance from '../../src/app/api/instance.js';
import { createPinia } from 'pinia';
import { createMemoryHistory, createRouter } from 'vue-router';

import i18n from '../../src/app/locale/i18n';
import WebitelUi from '../../src/app/plugins/webitel/ui-sdk';

const router = createRouter({
	history: createMemoryHistory(),
	routes: [
		{
			path: '/:pathMatch(.*)*',
			component: {
				template: '<div />',
			},
		},
	],
});

config.global.plugins = [
	WebitelUi,
	i18n,
	createPinia(),
	router,
];

window.scrollTo = () => {};

/*
 * Global axios mock.
 *
 * Issue: components mounted in tests (e.g. `the-contacts.vue`) trigger API
 * calls via `@webitel/api-services` -> `webitel-sdk` `*ApiFactory(...)` ->
 * a real axios instance built by `getDefaultInstance()` (api-services
 * internal `generateInstance` -> `axios.create()`). Axios v1 in Node uses
 * the `node:net` http adapter, so requests escape happy-dom and hit the
 * network, yielding `ECONNREFUSED localhost:3000` (happy-dom origin +
 * `VITE_API_URL=/api`). These rejections are unhandled and surface as
 * vitest "Errors" in CI even when assertions pass.
 *
 * Fix: doMock the `axios` package itself so every `axios.create(...)` and
 * direct method call returns the ui-sdk axios mock. This catches
 * [Claude] api-services' internal `generateInstance` and any
 * other axios consumer regardless of the import path they take.
 */
const mockAxiosInstance = axiosMock()().default;
vi.doMock('axios', () => ({
	default: {
		...mockAxiosInstance,
		create: vi.fn(() => mockAxiosInstance),
	},
	...mockAxiosInstance,
	create: vi.fn(() => mockAxiosInstance),
	isCancel: () => false,
}));

const axios = axiosMock();
vi.doMock('@aliasedDeps/api-services/axios', () => ({
	default: () => axios().default,
}));

const { createUserAccessControl } = await import(
	'../../src/app/composables/useUserAccessControl'
);
const { useUserinfoStore } = await import(
	'../../src/modules/userinfo/store/userinfoStore'
);
createUserAccessControl(useUserinfoStore);
