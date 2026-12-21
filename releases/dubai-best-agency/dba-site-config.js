/* RELEASE copy (the preview-only `html:` / `url:` lines are removed: the popup frames /ranking-guide itself).
   Dubai Best Agency - configuration of shared/site-ui.js (load it BEFORE dba-site-ui.js).
   Everything the shared script cannot know about this site lives here: section labels, the card selectors,
   the per-project map locations and the guide popup. Edit the coordinates below (they are PLACEHOLDERS that
   place each project in its area - replace them with the exact project location). */
/* Dubai Best Agency - configuration of shared/site-ui.js (load it BEFORE dba-site-ui.js).
   Everything the shared script cannot know about this site lives here: section labels, the card selectors,
   the per-project map locations and the guide popup. Edit the coordinates below (they are PLACEHOLDERS that
   place each project in its area - replace them with the exact project location). */
window.SITE_UI = {
  root: '.dba-home',
  labels: ['Home', 'Properties', 'Partner offers', 'Opportunities', 'About us', 'Workspace'],
  reveal: { items: '.zen-hero-copy, .zen-hero-copy > *, .dba-market > .dba-section-title, .dba-market > .dba-markets, .dba-market > .dba-filters, .dba-market > .dba-rank-filters, .dba-market > .dba-toolbar, .dba-market .dba-property, .dba-opportunities > *, .dba-partners .dba-section-title, .dba-partners .dba-paths a, .dba-about > *, .dba-member > *' },
  list: { container: '.dba-cards', item: '.dba-property', pager: '.dba-pages button', anchor: '.dba-toolbar', section: '.dba-market', header: '.zen-nav' },   /* anchor/section/header: keep the filters in view after a page change (the site scrolls the toolbar to the top) */
  filters: { mq: '(max-width:700px)', section: '.dba-market', bar: '.dba-filters', fields: ':scope > label:not(.dba-location)', extra: ['.dba-rank-filters'], count: '.dba-sort [role="status"]', countRoot: '.dba-toolbar' },   /* phones: search bar + "Filters" button + bottom sheet */
  menu: { mq: '(max-width:700px)', header: '.zen-nav', nav: '.zen-nav nav' },   /* phones: header = brand + menu button, the links go into a panel */
  view: { mq: '(max-width:700px)', section: '.dba-market', host: '.dba-toolbar .dba-sort' },   /* phones: Grid / List switch for the property list */
  tabbar: { mq: '(max-width:700px)', header: '.zen-nav', items: [{ label: 'Home', href: '#home', icon: 'home' }, { label: 'Properties', href: '#properties', icon: 'grid' }, { label: 'Offers', href: '#partner-offers', icon: 'tag' }, { label: 'Join', href: '#pathways', icon: 'users' }, { label: 'About', href: '#about', icon: 'info' }] },   /* phones: floating bottom tab bar (jumps to these section ids) */
  hero: { copy: '.zen-hero-copy', after: 'h1', secondary: '.zen-explore',
    title: 'The Dubai property <em>network.</em>',   /* DRAFT copy (owner approved the word "network"); replaces the slogan in the hero only */
    sub: 'Browse off-plan and ready properties direct from agencies and developers, or join the network as an agency, developer or agent.',
    primary: { label: 'Browse {n} properties', fallback: 'Browse properties', href: '#properties' },   /* the one main action: N is read from the list's own status line */
    areas: { label: 'Now listing in', card: '.dba-property', area: '.dba-area', max: 3 },   /* proof from real data: the areas of the listed projects */
    search: { mobile: '(max-width:700px)', section: '#properties', filters: '.dba-filters', button: 'Search properties', countLabel: 'Search {n} properties', status: '.dba-sort [role="status"]', quickLabel: 'Popular', aria: 'Search properties',
      fields: [{ label: 'Location or project', from: 'Location or project', placeholder: 'Community or project' }, { label: 'Property type', from: 'Property type' }, { label: 'Bedrooms', from: 'Bedrooms' }, { label: 'Max. price (AED)', from: 'Max. price' }],
      quick: [{ label: 'Off-plan', chip: 'Off-plan' }, { label: 'Ready', chip: 'Ready' }, { label: 'Pool investment', href: '/?market=dubai&opportunity=pool#properties' }, { label: 'Partnerships', href: '/?market=dubai&opportunity=partnership#properties' }, { label: 'Off-plan loans', href: '/?market=dubai&opportunity=off-plan-loan#properties' }] } },   /* hero: one-line purpose + a floating search that drives the real filter bar (desktop) */
  roles: { trigger: '.zen-hero .zen-explore:not(.ui-hcta)', label: 'Join the network', title: 'Join the Dubai property network', lead: 'Which describes you?',
    items: [
      { icon: 'key', title: 'I represent an agency', text: 'Bring your agency to the network and showcase the properties you represent.', action: 'Register an agency', href: '/firms/register?type=Real%20estate%20firm' },
      { icon: 'building', title: 'I am a property developer', text: 'Introduce your developments to buyers, investors and agency partners.', action: 'Register a developer', href: '/firms/register?type=Developer' },
      { icon: 'user', title: 'I am an independent agent', text: 'Work without a company? Apply for access as a Zenith outsourced agent.', action: 'Register as a freelancer', href: '/join/freelancer' }
    ], foot: { text: 'Already registered?', link: 'Enter the portal', href: '/visit' } },   /* the hero CTA opens a "who are you?" chooser instead of going to a single audience */
  /* dialogActions ("Find on map" fallback) intentionally OFF: a map button appears only when the data has its own link. To re-enable: dialogActions: { dialog: '.dba-dialog', info: 'article > div', title: 'h2', area: '.dba-area', button: 'a.dba-button', fallbackMap: { label: 'Find on map', city: 'Dubai' } } */
  showcase: { section: '.zen-hero', title: 'Featured now', card: '.dba-property', photo: '.dba-photo img', area: '.dba-area', project: '.dba-project', name: '.dba-list-name', price: '.dba-price', stage: '.dba-stage', open: '.dba-open-photo', max: 3, status: '.dba-sort [role=status]', live: 'properties live', chips: ['Off-plan & ready', 'Agencies & developers'] },   /* hero (desktop): the first real cards + a live count, so the first screen shows what the site offers */
  emptyCta: { sel: '.dba-opportunities > .dba-empty', label: 'Become a partner', href: '#pathways' },   /* an empty "Partner offers" list points to the join paths */
  photoBg: { sel: '.dba-dialog .dba-photo' },   /* listing dialog: blurred copy of the photo behind the letter-boxed picture (landscape photos shown whole) */
  refract: { items: [{ sel: '.ui-tabbar', edge: [20, 22], scale: 30, chroma: true }, { sel: '.ui-tabbar .ui-tab-lens', edge: [24, 24], scale: 26, chroma: true }, { sel: '.zen-nav', edge: [26, 24], scale: 22, chroma: false }] },   /* Chromium only: light bends at the rim of the header pill, the tab bar and its lens (see site-ui.js 13) */
  gallery: { photo: '.dba-photo', controls: '.dba-gallery-controls' },   /* photo gallery arrows: transition between photos + segmented position bar */
  map: {
    container: '.dba-cards', item: '.dba-property', photo: '.dba-photo', name: '.dba-list-name', project: '.dba-project', area: '.dba-area',
    button: { anchor: '.dba-chips', before: '.dba-sort' },     /* "Map" button (all projects) right of the filter chips */
    /* key = the project name shown on the card; value = [latitude, longitude, short place label] */
    locations: {
      'Zenith J1': [25.0617, 55.2093, 'Jumeirah Village Circle'],
      'Zenith D1': [24.8987, 55.1602, 'Dubai South'],
      'Zenith D3': [24.9004, 55.1643, 'Dubai South'],
      'Zenith D5': [24.8962, 55.1688, 'Dubai South'],
      'Zenith D7': [24.8935, 55.1731, 'Dubai South'],
      'Armas': [24.8921, 55.1569, 'Dubai South'],
      'RIVIERA 66': [25.1668, 55.3002, 'Meydan'],
      'AZIZI RIVIERA 66, RIVIERA': [25.1668, 55.3002, 'Meydan']
    },
    /* fallback when a project has no entry above: the centre of its area */
    areas: { 'Jumeirah Village Circle': [25.0657, 55.2093], 'Dubai South': [24.8965, 55.1596], 'Meydan': [25.1569, 55.3017], 'Dubai Marina': [25.0805, 55.1403], 'Downtown Dubai': [25.1972, 55.2744], 'Business Bay': [25.1850, 55.2620] }
  },
  guide: {
    link: 'a.dba-guide-link', kicker: 'Ranking guide',
    /* the REAL /ranking-guide page opens in a popup (iframe, same origin), so its price-benchmark calculator keeps working.
       styles = regex on the href of OUR stylesheets that are copied into the frame so it gets the same look + theme. */
    frame: {
      styles: 'overrides\\.css|glass', bodyClass: 'dba-home', main: 'main.ranking-guide',
      css: 'html{color-scheme:normal!important}main.ranking-guide > header{display:none} main.ranking-guide{margin-top:0;padding-top:22px} html,body{background:transparent!important}html::before,html::after,body::before,body::after,.dba-stage,.dba-stage-night{display:none!important}'
    },
    text: [['Each flower represents one level', 'Each lit bar step represents one level']],   /* the icons are bars now (CSS), the sentence must match; ask the team to update the source text */
    select: 'main', drop: ['header', 'footer', '.rg-check', 'select'],
  }
};
