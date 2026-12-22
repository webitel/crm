import { UrlProtocol } from '@webitel/api-services/enums';

export const isAllowedLinkUrl = (url = ''): boolean => {
	try {
		return Object.values<string>(UrlProtocol).includes(new URL(url).protocol);
	} catch {
		return false;
	}
};
