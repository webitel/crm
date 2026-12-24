<template>
  <main class="object-wrap">
    <section class="object">
      <wt-app-header v-if="!shouldHideHeader">
        <wt-navigation-bar
          :current-app="currentApp"
          :nav="accessibleNav"
          :dark-mode="darkMode"
          :logo-route="StartPageRoutePaths.TheStartPage"
        />
        <wt-logo
          :dark-mode="darkMode"
          :logo-href="startPageHref"
        />
        <wt-dark-mode-switcher @changed-mode="setTheme" />
        <user-notifications-widget />
        <wt-app-navigator
          :apps="apps"
          :current-app="currentApp"
          :dark-mode="darkMode"
        />
        <wt-header-actions
          :build-info="{ release, build }"
          :user="userInfo"
          @logout="logoutUser"
          @settings="settings"
        />
      </wt-app-header>
      <div class="object-content-wrap">
        <router-view />
      </div>
    </section>
  </main>
</template>

<script lang="ts" setup>
import { WtNavigationBar } from '@webitel/ui-sdk/components';
import { WtApplication } from '@webitel/ui-sdk/enums';
import { WtDarkModeSwitcher } from '@webitel/ui-sdk/modules/Appearance';
import {
	UserNotificationsWidget,
	useUserNotificationsWidgetSocket,
} from '@webitel/ui-sdk/modules/UserNotificationsWidget';
import { storeToRefs } from 'pinia';
import { computed, inject } from 'vue';
import { useRoute } from 'vue-router';
import packageJson from './../../../package.json' with { type: 'json' };
import { useAppearanceStore } from '../../modules/appearance/store/appearanceStore';
import StartPageRoutePaths from '../../modules/start-page/router/internals/start-page-route-paths';
import { useNavStore } from '../../modules/start-page/stores/navStore';
import { useUserinfoStore } from '../../modules/userinfo/store/userinfoStore';

const route = useRoute();
const release = packageJson.version;
const build = import.meta.env.VITE_BUILD_NUMBER;

const appearanceStore = useAppearanceStore();
const { darkMode } = storeToRefs(appearanceStore);
const { setTheme } = useAppearanceStore();

const navStore = useNavStore();
const { initializeNav } = navStore;
const { nav } = storeToRefs(navStore);

useUserNotificationsWidgetSocket();

const currentApp = WtApplication.Crm;

const userInfoStore = useUserinfoStore();
const { hasApplicationVisibility, logoutUser } = userInfoStore;
const { userInfo } = storeToRefs(userInfoStore);

const shouldHideHeader = computed(() => !!route.meta.hideHeader);

const startPageHref = computed(() => import.meta.env.VITE_APPLICATION_HUB_URL);

// Initialize nav, if not initialized yet
initializeNav();

const accessibleNav = computed(() =>
	nav.value.filter(({ disabled }) => !disabled),
);

const apps = computed(() => {
	const agent = {
		name: WtApplication.Agent,
		href: import.meta.env.VITE_AGENT_URL,
	};
	const supervisor = {
		name: WtApplication.Supervisor,
		href: import.meta.env.VITE_SUPERVISOR_URL,
	};
	const history = {
		name: WtApplication.History,
		href: import.meta.env.VITE_HISTORY_URL,
	};
	const audit = {
		name: WtApplication.Audit,
		href: import.meta.env.VITE_AUDIT_URL,
	};
	const admin = {
		name: WtApplication.Admin,
		href: import.meta.env.VITE_ADMIN_URL,
	};
	const grafana = {
		name: WtApplication.Analytics,
		href: import.meta.env.VITE_GRAFANA_URL,
	};
	const crm = {
		name: WtApplication.Crm,
		href: import.meta.env.VITE_CRM_URL,
	};
	const wfm = {
		name: WtApplication.Wfm,
		href: import.meta.env.VITE_WFM_URL,
	};

	const config = inject<{
		ON_SITE?: boolean;
	}>('$config');

	const allApps: {
		name: WtApplication;
		href: string;
	}[] = [
		admin,
		supervisor,
		agent,
		history,
		audit,
		crm,
		wfm,
	];
	if (config?.ON_SITE) allApps.push(grafana);
	return allApps.filter(({ name }) => hasApplicationVisibility(name));
});

function settings() {
	const settingsUrl = import.meta.env.VITE_SETTINGS_URL;
	window.open(settingsUrl);
}
</script>

<style lang="scss" scoped>
.object-wrap {
  display: flex;
  width: 100%;
  height: 100%;
}

.object {
  flex-grow: 1;
  display: flex;
  flex-direction: column;
  height: 100%;
  width: 100%;
}

.object-content-wrap {
  flex: 1;
  min-height: 0;
}

.wt-dark-mode-switcher {
  margin-right: auto;
}
</style>
