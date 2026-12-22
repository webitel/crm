<template>
  <section class="chat-point-row-content">
    <header class="chat-point-row-content-header">
      <wt-icon-btn
        :icon="collapsed ? 'arrow-right' : 'arrow-down'"
        :disabled="!textRequiresExpansion"
        @click="toggle"
      />
      <timeline-row-initiator
        :text="initiator"
        :type="initiatorType"
      />
    </header>


    <!--    duplicate text elements to add expand/collapse transition -->
    <article
      v-if="point.text && collapsed"
      class="chat-point-row-content-text chat-point-row-content-text--collapsed"
    >
      <template
        v-for="(segment, index) in collapsedSegments"
        :key="index"
      >
        <a
          v-if="segment.href"
          class="chat-point-row-content-text__link"
          :href="segment.href"
          rel="noopener noreferrer"
          v-text="segment.text"
        />
        <span
          v-else
          v-text="segment.text"
        />
      </template>
    </article>

    <timeline-row-dropdown-transition
      v-if="textRequiresExpansion"
    >
      <article
        v-if="point.text && !collapsed"
        class="chat-point-row-content-text"
      >
        <template
          v-for="(segment, index) in segments"
          :key="index"
        >
          <a
            v-if="segment.href"
            class="chat-point-row-content-text__link"
            :href="segment.href"
            rel="noopener noreferrer"
            v-text="segment.text"
          />
          <span
            v-else
            v-text="segment.text"
          />
        </template>
      </article>
    </timeline-row-dropdown-transition>

    <footer
      v-if="showFooter"
      class="chat-point-row-content-footer"
    >
      <chat-point-timeline-row-file
        :file="point.file"
      />
    </footer>
  </section>
</template>

<script setup lang="ts">
import { tokenize } from 'linkifyjs';
import { computed, ref } from 'vue';

import TimelineRowDropdownTransition from '../../../../components/utils/timeline-row-dropdown-transition.vue';
import TimelineRowInitiator from '../../../../components/utils/timeline-row-initiator.vue';
import { TimelineInitiatorType } from '../../../../enums/TimelineInitiatorType.enum';
import ChatPointTimelineRowFile from './chat-point-timeline-row-file.vue';

const COLLAPSED_TEXT_LENGTH = 100;

const props = defineProps({
	point: {
		type: Object,
		required: true,
	},
});

const collapsed = ref(true);

const toggle = () => {
	collapsed.value = !collapsed.value;
};

const initiator = computed(() => {
	return props.point.peer?.name || '';
});

const initiatorType = computed(() => {
	if (props.point.peer?.type === 'user') return TimelineInitiatorType.Agent;
	if (props.point.peer?.type === 'bot') return TimelineInitiatorType.Bot;
	return TimelineInitiatorType.Contact;
});

const showFooter = computed(() => {
	return !!props.point.file;
});

const segments = computed(() => {
	return tokenize(props.point.text || '').map((token) => ({
		text: token.toString(),
		href: token.isLink ? token.toHref('http') : null,
	}));
});

const textRequiresExpansion = computed(() => {
	return props.point?.text?.length > COLLAPSED_TEXT_LENGTH;
});

const collapsedSegments = computed(() => {
	if (!textRequiresExpansion.value) return segments.value;

	let remainingLength = COLLAPSED_TEXT_LENGTH;
	const visibleSegments = segments.value.flatMap((segment) => {
		const text = segment.text.slice(0, remainingLength);
		remainingLength -= text.length;
		return text
			? [
					{
						...segment,
						text,
					},
				]
			: [];
	});

	return [
		...visibleSegments,
		{
			text: '...',
			href: null,
		},
	];
});
</script>

<style lang="scss" scoped>
.chat-point-row-content {
  display: flex;
  flex-direction: column;
  min-width: 0;
  gap: var(--spacing-xs);
}

.chat-point-row-content-header,
.chat-point-row-content-footer {
  display: flex;
  align-items: center;
  gap: var(--spacing-xs);
}

.chat-point-row-content-text {
  word-break: break-all;

  &--collapsed {
    overflow-x: hidden;
    height: 24px;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  :deep(.chat-point-row-content-text__link) {
    color: var(--link-color);
    transition: var(--transition);

    &:hover {
      color: var(--link--hover-color);
      text-decoration: underline;
    }
  }
}
</style>
