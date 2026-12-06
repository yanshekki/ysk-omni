/** Admin SPA constants — mirrors backend config spirit */

export const API_BASE = '/admin/api';

/** Session token storage key (OTP login only — never long-lived API keys) */
export const KEY_STORAGE = 'gog_admin_session';

export const LANG_KEY = 'gog_admin_lang';

export type PageId =
  | 'login'
  | 'dashboard'
  | 'chat'
  | 'chats'
  | 'keys'
  | 'documents'
  | 'media'
  | 'catalog'
  | 'runtimes'
  | 'audit'
  | 'settings'
  | 'apiFeatures'
  | 'usage'
  | 'ddos'
  | 'queue'
  | 'pm2'
  | 'system'
  | 'support'
  | 'business';

/** Hash-route map: #/media → page id */
export const PAGE_HASH: Record<string, PageId> = {
  login: 'login',
  dashboard: 'dashboard',
  chat: 'chat',
  chats: 'chats',
  keys: 'keys',
  documents: 'documents',
  media: 'media',
  catalog: 'catalog',
  runtimes: 'runtimes',
  audit: 'audit',
  settings: 'settings',
  'api-features': 'apiFeatures',
  apifeatures: 'apiFeatures',
  usage: 'usage',
  ddos: 'ddos',
  queue: 'queue',
  pm2: 'pm2',
  system: 'system',
  support: 'support',
  business: 'business',
};

export function pageToHash(page: PageId): string {
  if (page === 'apiFeatures') return 'api-features';
  if (page === 'login') return 'login';
  return page;
}

export type NavGroupId = 'workspace' | 'compute' | 'governance' | 'system';

export const NAV_GROUPS: {
  id: NavGroupId;
  labelKey: string;
  fallback: string;
  items: { id: PageId; labelKey: string }[];
}[] = [
  {
    id: 'workspace',
    labelKey: 'shell.groupWorkspace',
    fallback: 'Workspace',
    items: [
      { id: 'dashboard', labelKey: 'nav.dashboard' },
      { id: 'chat', labelKey: 'nav.chat' },
      { id: 'media', labelKey: 'nav.media' },
    ],
  },
  {
    id: 'compute',
    labelKey: 'shell.groupCompute',
    fallback: 'Models & Compute',
    items: [
      { id: 'catalog', labelKey: 'nav.catalog' },
      { id: 'runtimes', labelKey: 'nav.runtimes' },
      { id: 'queue', labelKey: 'nav.queue' },
    ],
  },
  {
    id: 'governance',
    labelKey: 'shell.groupGovernance',
    fallback: 'Access & Governance',
    items: [
      { id: 'keys', labelKey: 'nav.keys' },
      { id: 'usage', labelKey: 'nav.usage' },
      { id: 'chats', labelKey: 'nav.chats' },
      { id: 'documents', labelKey: 'nav.documents' },
      { id: 'settings', labelKey: 'nav.settings' },
      { id: 'apiFeatures', labelKey: 'nav.apiFeatures' },
      { id: 'ddos', labelKey: 'nav.ddos' },
    ],
  },
  {
    id: 'system',
    labelKey: 'shell.groupSystem',
    fallback: 'System & Ops',
    items: [
      { id: 'system', labelKey: 'nav.system' },
      { id: 'pm2', labelKey: 'nav.pm2' },
      { id: 'audit', labelKey: 'nav.audit' },
    ],
  },
];

export const FOOTER_NAV_ITEMS: { id: PageId; labelKey: string }[] = [
  { id: 'support', labelKey: 'nav.support' },
  { id: 'business', labelKey: 'nav.business' },
];

export const NAV_ITEMS: { id: PageId; labelKey: string }[] = [
  ...NAV_GROUPS.flatMap((g) => g.items),
  ...FOOTER_NAV_ITEMS,
];

/** Pages with no Admin API — skip pagePrimaryGetPath / route matrix. */
export const STATIC_NAV_PAGES: readonly PageId[] = ['support', 'business'];
