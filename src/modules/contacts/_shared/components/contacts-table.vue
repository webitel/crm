<template>
  <section class="table-section">
    <header class="table-title">
      <slot name="title">
        <h3 class="table-title__title">
          {{ props.header }}
        </h3>
      </slot>

      <slot name="action-bar" />
    </header>

    <div
      class="table-section__table-wrapper">
      <wt-loader v-show="isLoading" />

      <div
        v-show="!isLoading"
        class="table-wrapper"
      >
        <wt-table
          :data="dataList"
          :headers="shownHeaders"
          :selected="selected"
          sortable
          resizable-columns
          reorderable-columns
          @column-resize="columnResize"
          @column-reorder="columnReorder"
          @sort="updateSort"
          @update:selected="updateSelected"
        >
          <template #name="{ item }">
            <div class="username-wrapper">
              <wt-avatar
                size="xs"
                :username="item.name?.commonName"
              />

              <wt-item-link
                :link="{
                  name: `${CrmSections.Contacts}-card`,
                  params: { id: item.id },
                }"
              >
                {{ item.name?.commonName }}
              </wt-item-link>
            </div>
          </template>

          <template #user="{ item }">
            <wt-icon
              v-if="item.user"
              icon="webitel-logo"
            />
          </template>

          <template #groups="{ item }">
            <wt-display-chip-items
              v-if="item.groups?.data"
              :items="getGroupItems(item)"
            />
          </template>

          <template #about="{ item }">
            {{ item.about }}
          </template>

          <template #managers="{ item }">
            {{ item.managers?.data?.[0]?.user?.name }}
          </template>

          <template #labels="{ item }">
            <div
              v-if="item.labels?.data"
              class="contacts-labels-wrapper"
            >
              <wt-chip
                v-for="{ label, id } of item.labels.data"
                :key="id"
              >
                {{ label }}
              </wt-chip>
            </div>
          </template>

          <template
            v-for="column in communicationColumns"
            #[column.value]="{ item }"
            :key="column.value"
          >
            <wt-display-chip-items
              :items="toChipItems(item[column.value], column.getName)"
            />
          </template>

          <template
            v-for="header in variableHeaders"
            #[header.value]="{ item }"
            :key="header.field"
          >
            {{ getVariableValue(item, header.field ?? header.value) }}
          </template>

          <template
            v-for="header in customSlotHeaders"
            #[header.value]="{ item }"
            :key="header.field"
          >
            <display-dynamic-field-extension
              :field="header"
              :value="get(item, ['custom', header.field])"
            />
          </template>

          <template #actions="{ item }">
            <slot name="actions" :item="item" />
          </template>

          <!-- column filters (WTEL-7727): rendered only when the page provides them -->
          <template
            v-if="$slots['column-filter']"
            #column-filter="scope"
          >
            <slot name="column-filter" v-bind="scope" />
          </template>

          <template #empty>
            <wt-empty
              v-bind="emptyProps"
              @click:primary="emptyProps.primaryAction"
            />
          </template>
        </wt-table>

        <wt-pagination
          v-show="dataList.length"
          :next="next"
          :prev="page > 1"
          :size="size"
          debounce
          @change="updateSize"
          @next="updatePage(page + 1)"
          @prev="updatePage(page - 1)"
        />
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import type { WebitelContactsContact } from '@webitel/api-services/gen/models';
import { createTableStore } from '@webitel/ui-datalist';
import {
	WtDisplayChipItems,
	WtEmpty,
	WtTable,
} from '@webitel/ui-sdk/components';
import { CrmSections } from '@webitel/ui-sdk/enums';
import {
	isVariableHeader,
	type TableVariableHeader,
	VARIABLE_FIELD_PREFIX,
} from '@webitel/ui-sdk/modules/TableVariableColumnSelect';
import { useTableEmpty } from '@webitel/ui-sdk/src/modules/TableComponentModule/composables/useTableEmpty';
import deepmerge from 'deepmerge';
import get from 'lodash-es/get';
import { storeToRefs } from 'pinia';
import { computed, isRef } from 'vue';

import DisplayDynamicFieldExtension from '../../../configuration/modules/customization/modules/field-extensions/components/display-dynamic-field-extension.vue';
import {
	CommunicationType,
	communicationListFieldByType,
} from '../../modules/communications/enums/CommunicationType';
import { headers as contactBaseHeaders } from '../store/_internals/headers';

interface Props {
	header?: string;
	tableStore: ReturnType<ReturnType<typeof createTableStore>>;
	customHeaders?: {
		value: string;
		field: string;
	}[];
	emptyData?: {
		primaryActionText?: string | boolean;
		disabledPrimaryAction?: boolean;
		primaryAction?: () => void;
	};
}

const props = withDefaults(defineProps<Props>(), {
	customHeaders: () => [],
});

const {
	dataList,
	selected,
	isLoading,
	shownHeaders,
	page,
	size,
	next,
	error,
	filtersManager,
} = storeToRefs(props.tableStore);

const {
	updateSelected,
	updatePage,
	updateSize,
	updateSort,
	columnResize,
	columnReorder,
} = props.tableStore;

// [Claude] custom fields whose slot name matches a base column (e.g. a custom "groups" field) would override that column's slot
const baseHeaderValues = new Set(contactBaseHeaders.map(({ value }) => value));

const customSlotHeaders = computed(() =>
	props.customHeaders.filter(({ value }) => !baseHeaderValues.has(value)),
);

function getGroupItems(item: WebitelContactsContact) {
	return item.groups?.data?.map(({ group }) => group).filter(Boolean) ?? [];
}

const getVariableValue = (item: WebitelContactsContact, field: string) => {
	const key = field.replace(VARIABLE_FIELD_PREFIX, '');
	return item.variables?.data?.find((variable) => variable.key === key)?.value;
};

const communicationColumns = [
	{
		value: communicationListFieldByType[CommunicationType.Phones],
		getName: (phone) => phone.number,
	},
	{
		value: communicationListFieldByType[CommunicationType.Emails],
		getName: (email) => email.email,
	},
	{
		value: communicationListFieldByType[CommunicationType.Messaging],
		getName: (client) => client.user?.name,
	},
] as const;

const variableHeaders = computed<TableVariableHeader[]>(() =>
	(shownHeaders.value || []).filter(isVariableHeader),
);

const toChipItems = (list, getName) =>
	(list?.data ?? list ?? [])
		.slice()
		.sort((a, b) => Number(Boolean(b.primary)) - Number(Boolean(a.primary)))
		.map((item) => ({
			id: item.id,
			name: getName(item),
		}));

const defaultEmptyProps = useTableEmpty({
	dataList,
	error,
	filters: computed(() => filtersManager.value.getAllValues()),
	isLoading,
});

/**
 * @author Oleksandr Palonnyi
 *
 * [WTEL-6801](https://webitel.atlassian.net/browse/WTEL-6801)
 *
 * the unwrapProps method is used to unwrap the data passed by useTableEmpty,
 * because if you use ‘return defaultEmptyProps’,
 * then vue will not be able to unwrap all the necessary props itself through v-bind=“emptyProps”
 * and the component will not work correctly
 */
function unwrapProps(obj: Record<string, unknown>) {
	return Object.fromEntries(
		Object.entries(obj).map(([key, val]) => [
			key,
			isRef(val) ? val.value : val,
		]),
	);
}

type EmptyProps = Record<string, unknown> & {
	showEmpty?: boolean;
	primaryAction?: () => void;
};

const emptyProps = computed<EmptyProps>(() => {
	if (!props.emptyData) {
		return unwrapProps(defaultEmptyProps) as EmptyProps;
	}

	return deepmerge.all([
		unwrapProps(defaultEmptyProps),
		props.emptyData,
	]) as EmptyProps;
});
</script>

<style scoped lang="scss">
.contacts {
  &-groups {
    display: flex;
    gap: var(--spacing-xs);
  }

  &-labels-wrapper {
    display: flex;
    flex-wrap: wrap;
    gap: var(--spacing-2xs);
  }
}

.username-wrapper {
  display: flex;
  align-items: flex-start;
  gap: var(--spacing-xs);

  .wt-avatar {
    flex: 0 0 var(--wt-avatar-size--size-xs);
  }
}
</style>
