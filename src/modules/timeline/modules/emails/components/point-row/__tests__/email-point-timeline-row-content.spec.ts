import { mount } from '@vue/test-utils';
import { describe, expect, it, vi } from 'vitest';

import EmailPointTimelineRowContent from '../email-point-timeline-row-content.vue';

const purifier = vi.hoisted(() => ({
	addHook: vi.fn(),
	sanitize: vi.fn((html: string) => html),
}));

vi.mock('dompurify', () => ({
	default: () => purifier,
}));

const mountContent = () =>
	mount(EmailPointTimelineRowContent, {
		props: {
			subject: {},
			body: '<p>hello</p>',
			opened: true,
		},
		shallow: true,
	});

describe('email point timeline row content', () => {
	it('forbids page styles and form elements in the body', () => {
		const wrapper = mountContent();

		expect(purifier.sanitize).toHaveBeenCalledWith('<p>hello</p>', {
			FORBID_TAGS: [
				'style',
				'form',
				'input',
				'button',
				'textarea',
				'select',
			],
			FORBID_ATTR: [
				'action',
				'formaction',
			],
		});
		expect(wrapper.text()).toContain('hello');
	});

	it('adds rel to links', () => {
		mountContent();
		const [hookName, hook] = purifier.addHook.mock.lastCall;
		const link = document.createElement('a');
		link.setAttribute('href', 'https://webitel.com');

		hook(link);

		expect(hookName).toBe('afterSanitizeAttributes');
		expect(link.getAttribute('rel')).toBe('noopener noreferrer');
	});
});
