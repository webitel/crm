import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';

import ChatPointTimelineRowContent from '../chat-point-timeline-row-content.vue';

const renderText = (text: string) =>
	mount(ChatPointTimelineRowContent, {
		props: {
			point: {
				text,
			},
		},
		shallow: true,
	});

describe('chat point timeline row content', () => {
	it('shows markup from a message as text', () => {
		const text = '<style>body{}</style><form><b style="a">x</b></form>';

		const wrapper = renderText(text);

		expect(wrapper.find('style, form, b').exists()).toBe(false);
		expect(wrapper.find('article').text()).toBe(text);
	});

	it('renders links as anchors', () => {
		const link = renderText('see https://webitel.com/a?b=1&c=2 now').find('a');

		expect(link.attributes('href')).toBe('https://webitel.com/a?b=1&c=2');
		expect(link.attributes('rel')).toBe('noopener noreferrer');
		expect(link.text()).toBe('https://webitel.com/a?b=1&c=2');
	});

	it('shows an address with an unsupported scheme as text', () => {
		expect(renderText('javascript:void(0)').find('a').exists()).toBe(false);
	});

	it('cuts the collapsed view by text length and keeps the full link address', () => {
		const url = `https://webitel.com/${'a'.repeat(100)}`;

		const wrapper = renderText(`go ${url}`);

		expect(wrapper.find('article').text()).toBe(
			`${`go ${url}`.slice(0, 100)}...`,
		);
		expect(wrapper.find('a').attributes('href')).toBe(url);
	});
});
