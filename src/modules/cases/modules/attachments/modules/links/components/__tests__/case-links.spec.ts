import { mount } from '@vue/test-utils';
import { describe, expect, it, vi } from 'vitest';
import { defineComponent, ref } from 'vue';

import CaseLinks from '../case-links.vue';

const links = vi.hoisted(() => [
	{
		url: 'https://webitel.com',
		name: 'site',
	},
	{
		url: 'javascript:void(0)',
		name: 'unsupported',
	},
	{
		url: 'webitel.com',
		name: 'relative',
	},
]);

vi.mock('@webitel/ui-datalist/card', () => ({
	useCardComponent: () => ({
		modelValue: ref({}),
		isNew: ref(false),
	}),
}));

vi.mock('../../../../../../stores/card/casesCardStore', () => ({
	useCasesCardStore: vi.fn(),
}));

vi.mock('../../stores/datalist/caseLinksDatalistStore', () => ({
	useCaseLinksDatalistStore: () => ({
		dataList: ref(links),
		selected: ref([]),
		isLoading: ref(false),
		shownHeaders: ref([]),
		loadDataList: vi.fn(),
		deleteEls: vi.fn(),
		updateSelected: vi.fn(),
		updateSize: vi.fn(),
		initialize: vi.fn(),
	}),
}));

vi.mock('../../../../composables/useCaseAttachments', () => ({
	useCaseAttachments: () => ({
		pendingItems: ref([]),
		isPendingItemsLoading: ref(false),
	}),
}));

vi.mock('../../../../../../composables/useCaseAccessState', () => ({
	useCaseAccessState: () => ({
		isEditable: ref(false),
		isReadOnly: ref(true),
	}),
}));

vi.mock('../../../../../../../../app/composables/useUserAccessControl', () => ({
	useUserAccessControl: () => ({
		hasCreateAccess: ref(false),
		hasUpdateAccess: ref(false),
		hasDeleteAccess: ref(false),
	}),
}));

const WtTableStub = defineComponent({
	props: [
		'data',
	],
	template:
		'<div><div v-for="item in data" :key="item.name"><slot name="name" :item="item" /></div></div>',
});

describe('case links', () => {
	it('makes only links with an allowed scheme clickable', () => {
		const wrapper = mount(CaseLinks, {
			props: {
				itemId: '1',
			},
			shallow: true,
			global: {
				stubs: {
					'wt-table': WtTableStub,
				},
			},
		});

		const anchors = wrapper.findAll('a');

		expect(anchors.map((a) => a.attributes('href'))).toEqual([
			'https://webitel.com',
		]);
		expect(anchors[0].attributes('rel')).toBe('noopener noreferrer');
		expect(wrapper.text()).toContain('unsupported');
		expect(wrapper.text()).toContain('relative');
	});
});
