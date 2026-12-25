import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { RouteLocationNormalized } from 'vue-router';

import { createAuthGuard } from '../authGuard';

const route = (query: RouteLocationNormalized['query'] = {}) =>
	({
		path: '/',
		query,
	}) as RouteLocationNormalized;

describe('authGuard', () => {
	const originalLocation = window.location;

	beforeEach(() => {
		Object.defineProperty(window, 'location', {
			value: {
				href: 'https://webitel.test/crm/',
			},
			writable: true,
		});
	});

	afterEach(() => {
		Object.defineProperty(window, 'location', {
			value: originalLocation,
			writable: true,
		});
		localStorage.clear();
	});

	it('redirects to auth when no token is stored', () => {
		const onUnauthorized = vi.fn();

		createAuthGuard({
			onUnauthorized,
		})(route());

		expect(onUnauthorized).toHaveBeenCalled();
		expect(window.location.href).toBe(
			`${import.meta.env.VITE_AUTH_URL}?redirectTo=${encodeURIComponent('https://webitel.test/crm/')}`,
		);
	});

	it('redirects to auth and ignores a token passed in the url', () => {
		createAuthGuard()(
			route({
				accessToken: 'foreign-token',
			}),
		);

		expect(window.location.href).toContain(
			`${import.meta.env.VITE_AUTH_URL}?redirectTo=`,
		);
		expect(localStorage.getItem('access-token')).toBeNull();
	});

	it('leaves the token out of the redirect address', () => {
		window.location.href =
			'https://webitel.test/crm/cases?accessToken=foreign-token&tab=list';

		createAuthGuard()(
			route({
				accessToken: 'foreign-token',
			}),
		);

		expect(window.location.href).toBe(
			`${import.meta.env.VITE_AUTH_URL}?redirectTo=${encodeURIComponent('https://webitel.test/crm/cases?tab=list')}`,
		);
	});

	it('strips a token from the url without storing it', () => {
		localStorage.setItem('access-token', 'own-token');

		const result = createAuthGuard()(
			route({
				accessToken: 'foreign-token',
				tab: 'list',
			}),
		);

		expect(result).toEqual(
			expect.objectContaining({
				query: {
					tab: 'list',
				},
			}),
		);
		expect(localStorage.getItem('access-token')).toBe('own-token');
	});

	it('lets navigation through when a token is stored', () => {
		localStorage.setItem('access-token', 'own-token');

		expect(createAuthGuard()(route())).toBe(true);
	});
});
