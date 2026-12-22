<template>
  <div class="email-point-timeline-subject">
    <wt-divider />

    <div>
      <p
        v-if="subject"
        class="email-point-timeline-subject__title typo-subtitle-1"
      >
        {{ t('timeline.emails.subject') }}:
        <span>{{ props.subject }}</span>
      </p>
      <p
        v-if="content && opened"
        v-html="content"
      ></p>
    </div>
  </div>
</template>

<script setup lang="ts">
import createDOMPurify from 'dompurify';
import MarkdownIt from 'markdown-it';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';

const md = new MarkdownIt({
	linkify: true,
	html: true,
});

const purifier = createDOMPurify(window);

purifier.addHook('afterSanitizeAttributes', (node) => {
	if (node.hasAttribute('href')) {
		node.setAttribute('rel', 'noopener noreferrer');
	}
});

const props = defineProps({
	subject: {
		type: Object,
		required: true,
	},
	body: {
		type: String,
	},
	opened: {
		type: Boolean,
		default: false,
	},
});

const { t } = useI18n();

const content = computed(() => {
	return purifier.sanitize(md.render(props.body ?? ''), {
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
});
</script>

<style
  scoped
  lang="scss"
>
@use '@webitel/ui-sdk/src/css/main' as *;

.email-point-timeline-subject {
  display: flex;
  gap: var(--spacing-xs);
  flex-direction: column;

}
</style>
