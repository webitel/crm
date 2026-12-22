<template>
  <delete-confirmation-popup
    :callback="deleteCallback"
    :delete-count="deleteCount"
    :shown="isConfirmationPopup"
    @close="closeDelete"
  />

  <div class="case-links table-page">
    <section class="table-section">
      <header class="table-title">
        <h3 class="case-section-title">
          {{ t('cases.attachments.links') }}
        </h3>
        <wt-action-bar
          v-if="!isReadOnly"
          :disabled:add="isTableActionAddDisabled"
          :disabled:delete="isTableActionDeleteDisabled"
          :include="[IconAction.ADD, IconAction.DELETE]"
          @click:add="startAddingLink"
          @click:delete="
            askDeleteConfirmation({
              deleted: selected,
              callback: () => handleBulkDelete(selected),
            })
          "
        >
        </wt-action-bar>
      </header>

      <wt-inline-add-panel
        v-if="isFormVisible"
        :disabled-add-action="isFormAddActionDisabled"
        @reset="resetForm"
        @submit="submitLink"
      >
        <template>
        <wt-input-text
          :placeholder="t('cases.attachments.url')"
          :model-value="linkDraft.url"
          :regle-validation="linkValidation.$fields.url"
          class="link-form__input"
          @update:model-value="linkDraft.url = $event"
        />
        <wt-input-text
          :placeholder="t('cases.attachments.linkText')"
          :model-value="linkDraft.name"
          class="link-form__input"
          @update:model-value="linkDraft.name = $event"
        />
          </template>
      </wt-inline-add-panel>

      <wt-empty
        v-show="showEmpty && !isPendingItemsLoading"
        :text="t('cases.attachments.emptyLinksText')"
      />

      <wt-loader
        v-show="isLoading || isPendingItemsLoading"
        size="sm"
      />

      <div
        v-show="isTableVisible"
        class="table-section__table-wrapper"
      >
        <wt-table
          :data="currentDataList"
          :headers="headers"
          :selected="selected"
          :selectable="isEditable"
          headless
          @update:selected="updateSelected"
        >
          <template #name="{ item }">
            <component
              :is="isAllowedLinkUrl(item?.url) ? 'a' : 'span'"
              class="case-links__link"
              v-bind="
                isAllowedLinkUrl(item?.url)
                  ? { href: item.url, target: '_blank', rel: 'noopener noreferrer' }
                  : {}
              "
            >
              <wt-icon
                class="case-links__link-icon"
                icon="link"
              />
              <span>
                {{ item?.name || item?.url }}
              </span>
            </component>
          </template>

          <template #createdBy="{ item }">
            {{ item?.createdBy?.name }}
          </template>

          <template #actions="{ item }">
            <template v-if="!isReadOnly">
              <wt-icon-action
                :disabled="isLinkEditActionDisabled"
                action="edit"
                @click="startEditingLink(item)"
              />
              <wt-icon-action
                :disabled="isLinkDeleteActionDisabled"
                action="delete"
                @click="
                  askDeleteConfirmation({
                    deleted: [item],
                    callback: () => handleLinkDelete(item),
                  })
                "
              />
            </template>
          </template>
        </wt-table>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { useRegleSchema } from '@regle/schemas';
import { CaseLinksAPI } from '@webitel/api-services/api';
import type { WebitelCasesCase } from '@webitel/api-services/gen/models';
import { caseLinkSchema } from '@webitel/api-services/validations';
import { useCardComponent } from '@webitel/ui-datalist/card';
import { WtInlineAddPanel } from '@webitel/ui-sdk/components';
import type { EventBus } from '@webitel/ui-sdk/composables';
import { IconAction } from '@webitel/ui-sdk/enums';
import DeleteConfirmationPopup from '@webitel/ui-sdk/src/modules/DeleteConfirmationPopup/components/delete-confirmation-popup.vue';
import { useDeleteConfirmationPopup } from '@webitel/ui-sdk/src/modules/DeleteConfirmationPopup/composables/useDeleteConfirmationPopup';
import { useTableEmpty } from '@webitel/ui-sdk/src/modules/TableComponentModule/composables/useTableEmpty';
import { storeToRefs } from 'pinia';
import { computed, inject, reactive } from 'vue';
import { useI18n } from 'vue-i18n';
import { useUserAccessControl } from '../../../../../../../app/composables/useUserAccessControl';
import { useCaseAccessState } from '../../../../../composables/useCaseAccessState';
import { useCasesCardStore } from '../../../../../stores/card/casesCardStore';
import { useCaseAttachments } from '../../../composables/useCaseAttachments';
import { AttachmentsTypes } from '../../../enums/AttachmentsTypes';
import { useCaseLinksDatalistStore } from '../stores/datalist/caseLinksDatalistStore';
import { isAllowedLinkUrl } from '../utils/isAllowedLinkUrl';

const props = defineProps<{
	itemId: string;
}>();

const { isEditable, isReadOnly } = useCaseAccessState();
const { modelValue, isNew } = useCardComponent<WebitelCasesCase>({
	useCardStore: useCasesCardStore,
	manualSetup: true,
});

const { t } = useI18n();
const eventBus = inject<EventBus>('$eventBus');

// [Claude] links are saved/edited/deleted on existing case immediately, without "Save" click, so we inform user about it
function showInfoNotification(textKey: string) {
	eventBus?.$emit('notification', {
		type: 'info',
		text: t(textKey),
	});
}

const { hasCreateAccess, hasUpdateAccess, hasDeleteAccess } =
	useUserAccessControl({
		useUpdateAccessAsAllMutableChecksSource: true,
	});

const linksStore = useCaseLinksDatalistStore();
const {
	dataList,
	selected,
	isLoading,
	shownHeaders: headers,
} = storeToRefs(linksStore);
const { loadDataList, deleteEls, updateSelected, updateSize, initialize } =
	linksStore;

const {
	isVisible: isConfirmationPopup,
	deleteCount,
	deleteCallback,
	askDeleteConfirmation,
	closeDelete,
} = useDeleteConfirmationPopup();

const isTableActionAddDisabled = computed(() => {
	return (
		!hasCreateAccess.value ||
		formState.isAdding ||
		formState.editingLink ||
		!isEditable.value ||
		isPendingItemsLoading.value
	);
});

const isTableActionDeleteDisabled = computed(() => {
	return (
		!isEditable.value ||
		!hasDeleteAccess.value ||
		!selected.value.length ||
		isPendingItemsLoading.value
	);
});

const isFormVisible = computed(() => {
	return hasUpdateAccess.value && (formState.isAdding || formState.editingLink);
});

const isFormAddActionDisabled = computed(() => {
	return linkValidation.$invalid || isPendingItemsLoading.value;
});

const isTableVisible = computed(() => {
	return (
		!isLoading.value &&
		currentDataList.value.length &&
		!isPendingItemsLoading.value
	);
});

const isLinkEditActionDisabled = computed(() => {
	return !isEditable.value || !hasUpdateAccess.value || formState.isAdding;
});

const isLinkDeleteActionDisabled = computed(() => {
	return !isEditable.value || !hasDeleteAccess.value;
});

// Transform and process functions for links
const transformStoreItemToPending = (linkData) => ({
	name: linkData.input?.name || linkData.name,
	url: linkData.input?.url || linkData.url,
});

const addLink = async (link) => {
	await CaseLinksAPI.add({
		parentId: props.itemId,
		input: {
			name: link.name,
			url: link.url,
		},
	});
};

const {
	pendingItems: pendingLinks,
	isPendingItemsLoading,
	addNewItem,
	handleDeleteData,
	deletePendingItem,
	updatePendingItem,
	deleteMultiplePendingItems,
} = useCaseAttachments({
	itemInstance: modelValue,
	isNew,
	storePath: AttachmentsTypes.Links,
	loadData: loadDataList,
	transformStoreItemToPending,
	processItemToAPI: addLink,
	deleteData: deleteEls,
});

const currentDataList = computed(() =>
	isNew.value ? pendingLinks.value : dataList.value,
);
const { showEmpty } = useTableEmpty({
	dataList: currentDataList,
	isLoading,
});

updateSize(100);
if (!isNew.value) {
	initialize({
		parentId: props.itemId,
	});
}

// Form state for links
const formState = reactive({
	isAdding: false,
	editingLink: null,
});

const linkDraft = reactive({
	url: '',
	name: '',
});

const { r$: linkValidation } = useRegleSchema(linkDraft, caseLinkSchema, {
	autoDirty: true,
});

function fillLinkDraft({ url = '', name = '' } = {}) {
	linkDraft.url = url;
	linkDraft.name = name;
}

function startAddingLink() {
	formState.isAdding = true;
	formState.editingLink = null;
	fillLinkDraft();
	linkValidation.$touch();
}

function startEditingLink(link) {
	formState.isAdding = false;
	formState.editingLink = link;
	fillLinkDraft(link);
	linkValidation.$touch();
}

function resetForm() {
	formState.isAdding = false;
	formState.editingLink = null;
	fillLinkDraft();
	linkValidation.$reset();
}

async function submitLink() {
	const { editingLink } = formState;
	const { url: linkUrl } = linkDraft;
	const name = linkDraft.name || linkUrl;

	if (editingLink) {
		// Handle editing existing or pending link
		await handleLinkEdit(editingLink);
	} else {
		// Handle creating new link - use composable
		const linkData = {
			name,
			url: linkUrl,
		};
		const storeData = {
			input: {
				name,
				url: linkUrl,
			},
		};
		await addNewItem(linkData, storeData);

		if (!isNew.value) {
			showInfoNotification('cases.attachments.notifications.linkAdded');
		}
	}

	resetForm();
}

async function updateExistingLink(editingLink, name, linkUrl) {
	await CaseLinksAPI.patch({
		parentId: props.itemId,
		linkId: editingLink.etag,
		changes: {
			name,
			url: linkUrl,
		},
	});
	await loadDataList();
	showInfoNotification('cases.attachments.notifications.linkReplaced');
}

// Function to handle deletion of pending links
async function handleLinkDelete(link) {
	if (isNew.value) {
		await deletePendingItem(link);
		return;
	}

	await handleDeleteData(link);
	showInfoNotification('cases.attachments.notifications.linkDeleted');
}

// Function to handle editing of pending links
async function handleLinkEdit(link) {
	await (isNew.value
		? updatePendingItem(link, {
				name: linkDraft.name,
				url: linkDraft.url,
			})
		: updateExistingLink(link, linkDraft.name, linkDraft.url));
}

// Function to handle bulk deletion of links (pending or existing)
async function handleBulkDelete(links) {
	if (isNew.value) {
		await deleteMultiplePendingItems(links);
		return;
	}

	await handleDeleteData(links);
	showInfoNotification('cases.attachments.notifications.linkDeleted');
}
</script>

<style lang="scss" scoped>
.case-links {
  &__link {
    display: flex;
    gap: var(--spacing-xs);

    &:any-link {
      color: var(--link-color);
      cursor: pointer;

      &:hover {
        color: var(--link--hover-color);
      }
    }
  }

  &__link-icon {
    flex-shrink: 0;
  }

  .link-form__input {
    flex: 1;
  }
}

.wt-loader {
  margin: auto;
}
</style>
