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
  reveal: { items: '.dba-market > .dba-section-title, .dba-market > .dba-markets, .dba-market > .dba-filters, .dba-market > .dba-rank-filters, .dba-market > .dba-toolbar, .dba-market .dba-property, .dba-opportunities > *, .dba-partners .dba-section-title, .dba-partners .dba-paths a, .dba-about > *, .dba-member > *' },
  list: { container: '.dba-cards', item: '.dba-property', pager: '.dba-pages button', anchor: '.dba-toolbar', section: '.dba-market', header: '.zen-nav' },   /* anchor/section/header: keep the filters in view after a page change (the site scrolls the toolbar to the top) */
  filters: { mq: '(max-width:700px)', section: '.dba-market', bar: '.dba-filters', fields: ':scope > label:not(.dba-location)', extra: ['.dba-rank-filters'], count: '.dba-sort [role="status"]', countRoot: '.dba-toolbar' },   /* phones: search bar + "Filters" button + bottom sheet */
  /* round 32: the site is moving to a new domain (b2b4c.com) and will no longer be called "Dubai Best Agency". WORKING NAME = the domain's name; change `to` when the real brand name is decided.
     This replaces the old name everywhere it is shown (header, splash, dialogs, page title) without touching the source. Remove the key once the source itself is renamed. */
  rename: { from: 'Dubai Best Agency', to: 'B2B4C' },
  homeLink: { nav: '.zen-nav nav', label: 'Home', href: '#home' },   /* desktop header: a Home link that scrolls back to the hero (phones: the tab bar already has Home) */
  menu: { mq: '(max-width:700px)', header: '.zen-nav', nav: '.zen-nav nav' },   /* phones: header = brand + menu button, the links go into a panel */
  view: { mq: '(max-width:700px)', section: '.dba-market', host: '.dba-toolbar .dba-sort' },   /* phones: Grid / List switch for the property list */
  tabbar: { mq: '(max-width:700px)', header: '.zen-nav', items: [{ label: 'Home', href: '#home', icon: 'home' }, { label: 'Properties', href: '#properties', icon: 'grid' }, { label: 'Offers', href: '#partner-offers', icon: 'tag' }, { label: 'Join', href: '#pathways', icon: 'users' }, { label: 'About', href: '#about', icon: 'info' }] },   /* phones: floating bottom tab bar (jumps to these section ids) */
  /* round 29: the hero is now an intro flow (language -> big title -> "who are you?" -> a panel). DRAFT copy: the English text is the base; AR / FA / RU / ZH are
     machine-assisted drafts that a native speaker must review before they go live. Only these strings change language - the rest of the page stays English. */
  intro: {
    storeKey: 'ui-lang', hold: 1300, menuLabel: 'Language',     /* phones: the language switch is a row in the menu panel (the corner chip is desktop/tablet only) */
    langs: [
      { code: 'en', name: 'English', dir: 'ltr', hint: 'Choose your language' },
      { code: 'ar', name: 'العربية', dir: 'rtl', hint: 'اختر لغتك' },
      { code: 'fa', name: 'فارسی', dir: 'rtl', hint: 'زبان خود را انتخاب کنید' },
      { code: 'ur', name: 'اردو', dir: 'rtl', hint: 'اپنی زبان منتخب کریں' },
      { code: 'ru', name: 'Русский', dir: 'ltr', hint: 'Выберите язык' },
      { code: 'zh', name: '中文', dir: 'ltr', hint: '选择语言' }
    ],
    groups: [{ key: 'offer' }, { key: 'find' }],                 /* the role cards come in two groups (offer = developer / agency / seller, find = buying / renting); a click outside the cards folds them into a mini bar beside the title. Delete `groups` for one flat row */
    roles: [{ key: 'developer', icon: 'building', group: 'offer' }, { key: 'agency', icon: 'key', group: 'offer' }, { key: 'seller', icon: 'tag', group: 'offer' }, { key: 'buyer', icon: 'user', group: 'find', go: { purpose: 'Buy' } }, { key: 'rent', icon: 'home', group: 'find', badge: true, go: { purpose: 'Rent' } }],
    photoFit: { box: '.dba-market .dba-photo' },
    calm: true,                                                  /* >= 921px: the hero photo fades out during the ~5 s before the role cards rise (navy at night, light grey by day) */
    tabs: false,                                                 /* no tab bar inside a role (for now): a Back button returns to the role cards */
    deck: { max: 9, dockDelay: 5000 },                          /* >= 921px: the real listings fill the hero (3 x 3); after ~5 s the role cards rise from the bottom. Delete `deck` to go back to the plain role cards */
    searchRoles: ['buyer', 'rent'],                             /* roles whose panel starts with the real search form + three listings */
    actions: {
      developer: [{ key: 'register', href: '/firms/register?type=Developer', primary: true, icon: 'building' }, { key: 'offers', href: '#partner-offers', icon: 'doc' }, { key: 'portal', href: '/visit', icon: 'door' }],
      agency: [{ key: 'register', href: '/firms/register?type=Real%20estate%20firm', primary: true, icon: 'key' }, { key: 'offers', href: '#partner-offers', icon: 'doc' }, { key: 'portal', href: '/visit', icon: 'door' }],
      buyer: [{ key: 'browse', ns: 'person', href: '#properties', primary: true, icon: 'search' }, { key: 'map', ns: 'person', href: '#properties', map: true, icon: 'globe' }],
      seller: [{ key: 'list', href: '/join', primary: true, icon: 'tag' }],     /* /join = placeholder for the seller route (see sell below) */
      rent: [{ key: 'browse', href: '#properties', rent: true, primary: true, icon: 'search' }, { key: 'list', href: '/join', icon: 'tag' }]        /* rentals: placeholders until the site has a rental list / route */
    },
    alt: { agency: '/join/freelancer' },                       /* agency tab: a small link for independent agents */
    sell: { href: '/join' },                                    /* there is NO owner-listing route on the site yet: /join is a placeholder until the team decides */
    search: { section: '#properties', filters: '.dba-filters', status: '.dba-sort [role="status"]',
      fields: [{ from: 'Location or project', key: 'f.loc' }, { from: 'Property type', key: 'f.type' }, { from: 'Bedrooms', key: 'f.beds' }, { from: 'Max. price', key: 'f.price' }],
      heroFields: [{ from: 'Location or project', key: 'f.loc' }, { from: 'Property type', key: 'f.type' }, { from: 'Bedrooms', key: 'f.beds' }, { from: 'Max. price', key: 'f.price' }, { from: 'Listed by', key: 'f.by' }],      /* the hero search strip (Properties-page style, nothing applied) */
      quick: [{ key: 'q.off', chip: 'Off-plan' }, { key: 'q.ready', chip: 'Ready' }] },
    showcase: { card: '.dba-property', photo: '.dba-photo img', project: '.dba-project', name: '.dba-list-name', price: '.dba-price', area: '.dba-area', stage: '.dba-stage', open: '.dba-open-photo', max: 3 },
    text: {
      en: { 'developer.t': 'I\'m a developer', 'agency.t': 'I\'m an agency', 'buyer.t': 'I\'m buying', 'seller.t': 'I\'m selling', 'rent.t': 'I\'m here to rent', 'developer.s': 'Developer', 'agency.s': 'Agency', 'buyer.s': 'Buy', 'seller.s': 'Sell', 'rent.s': 'Rent', 'buyer.d': 'Find your next home or investment.', 'seller.d': 'Let agencies present your property.', 'buyer.lead': 'Search live projects, or find them on the map.', 'seller.lead': 'Partner agencies and developers present your property to qualified buyers.', 'seller.list.t': 'List your property', 'seller.list.d': 'Join the network', 'deck.all': 'See all properties', 'rent.go': 'Search rentals', 'rent.featured': 'Featured projects · rentals open soon', 'person.lead': 'Browse live projects, find them on the map, or list your own property.', 'person.browse.t': 'Browse properties', 'person.browse.d': 'Off-plan and ready, ranked by developer', 'person.map.t': 'Find on the map', 'person.map.d': 'Every project by location', 'person.sell.t': 'Sell your property', 'person.sell.d': 'Let partner agencies present it', 'rent.d': 'Find a home to rent in Dubai.', 'rent.lead': 'Find a home to rent, or list yours for rent.', 'rent.browse.t': 'Browse rentals', 'rent.browse.d': 'Homes to rent across Dubai', 'rent.list.t': 'List a rental', 'rent.list.d': 'For landlords and agencies', 'back': 'Back', 'group.offer.t': "I offer property", 'group.offer.s': "I offer", 'group.offer.d': "Developers, agencies and owners", 'group.find.t': "I'm looking for property", 'group.find.s': "I'm looking", 'group.find.d': "Buy or rent in Dubai", 'group.more': "show the role cards", 'group.nav': "Choose your role", 'f.by': "Listed by", 'new': 'New',
        title: 'The Dubai<br>property <em>network.</em>', lead: 'Who are you?', language: 'Language', loading: 'Loading…',
        'developer.d': 'Introduce your projects to buyers and agency partners.',
        'agency.d': 'Share your listings and partner with developers.',
        'person.t': 'Buyer or seller', 'person.d': 'Find your next property, or sell yours.',
        'developer.lead': 'Reach buyers, investors and agency partners.', 'agency.lead': 'List properties and partner with developers.',
        'developer.register.t': 'Register your company', 'developer.register.d': 'Create your developer profile',
        'agency.register.t': 'Register your agency', 'agency.register.d': 'Create your agency profile',
        'developer.offers.t': 'Partner offers', 'developer.offers.d': 'See the offers already in the network',
        'agency.offers.t': 'Partner offers', 'agency.offers.d': 'Offers you can present to your clients',
        'developer.portal.t': 'Enter the portal', 'developer.portal.d': 'Already registered? Sign in',
        'agency.portal.t': 'Enter the portal', 'agency.portal.d': 'Already registered? Sign in',
        'agency.alt': 'Independent agent? Apply here',
        'sub.buy': 'I want to buy', 'sub.sell': 'I want to sell',
        'buy.search': 'Search properties', 'buy.go': 'Search {n} properties', 'buy.go0': 'Search properties', 'buy.popular': 'Popular', 'buy.featured': 'Featured now', 'buy.live': 'properties live',
        'f.loc': 'Location or project', 'f.loc.ph': 'Community or project', 'f.type': 'Property type', 'f.beds': 'Bedrooms', 'f.price': 'Max. price (AED)', 'q.off': 'Off-plan', 'q.ready': 'Ready',
        'sell.t': 'Selling your property?', 'sell.d': 'Join the network and let agencies and developers present it to qualified buyers.', 'sell.a': 'Get started' },
      ar: { 'developer.t': 'أنا مطوّر عقاري', 'agency.t': 'أنا وكالة عقارية', 'buyer.t': 'أنا مشترٍ', 'seller.t': 'أنا بائع', 'rent.t': 'أبحث عن إيجار', 'developer.s': 'مطوّر', 'agency.s': 'وكالة', 'buyer.s': 'شراء', 'seller.s': 'بيع', 'rent.s': 'إيجار', 'buyer.d': 'اعثر على منزلك أو استثمارك القادم.', 'seller.d': 'دع الوكالات تعرض عقارك.', 'buyer.lead': 'ابحث في المشاريع المتاحة أو اعثر عليها على الخريطة.', 'seller.lead': 'تعرض الوكالات الشريكة والمطوّرون عقارك على مشترين مؤهلين.', 'seller.list.t': 'اعرض عقارك', 'seller.list.d': 'انضم إلى الشبكة', 'deck.all': 'عرض كل العقارات', 'rent.go': 'ابحث عن إيجارات', 'rent.featured': 'مشاريع مميزة · الإيجارات قريبًا', 'person.lead': 'تصفّح المشاريع المتاحة، شاهدها على الخريطة، أو اعرض عقارك.', 'person.browse.t': 'تصفّح العقارات', 'person.browse.d': 'على الخارطة وجاهزة، مرتّبة حسب المطوّر', 'person.map.t': 'اعثر عليها على الخريطة', 'person.map.d': 'كل مشروع حسب موقعه', 'person.sell.t': 'بِع عقارك', 'person.sell.d': 'دع الوكالات الشريكة تعرضه', 'rent.d': 'اعثر على منزل للإيجار في دبي.', 'rent.lead': 'اعثر على منزل للإيجار أو اعرض عقارك للإيجار.', 'rent.browse.t': 'تصفّح الإيجارات', 'rent.browse.d': 'منازل للإيجار في أنحاء دبي', 'rent.list.t': 'اعرض عقارًا للإيجار', 'rent.list.d': 'للمُلّاك والوكالات', 'back': 'رجوع', 'group.offer.t': "أعرض عقارًا", 'group.offer.s': "أعرض", 'group.offer.d': "مطوّرون ووكالات وملّاك", 'group.find.t': "أبحث عن عقار", 'group.find.s': "أبحث", 'group.find.d': "اشترِ أو استأجر في دبي", 'group.more': "إظهار بطاقات الأدوار", 'group.nav': "اختر دورك", 'f.by': "المُدرِج", 'new': 'جديد',
        title: 'شبكة العقارات<br>في <em>دبي.</em>', lead: 'من أنت؟', language: 'اللغة', loading: 'جارٍ التحميل…',
        'developer.d': 'قدّم مشاريعك للمشترين وشركاء الوكالات.',
        'agency.d': 'اعرض عقاراتك وتعاون مع المطوّرين.',
        'person.t': 'مشترٍ أو بائع', 'person.d': 'اعثر على عقارك القادم أو بِع عقارك.',
        'developer.lead': 'تواصل مع المشترين والمستثمرين وشركاء الوكالات.', 'agency.lead': 'اعرض العقارات وتعاون مع المطوّرين.',
        'developer.register.t': 'سجّل شركتك', 'developer.register.d': 'أنشئ ملف المطوّر الخاص بك',
        'agency.register.t': 'سجّل وكالتك', 'agency.register.d': 'أنشئ ملف وكالتك',
        'developer.offers.t': 'عروض الشركاء', 'developer.offers.d': 'اطّلع على العروض الموجودة في الشبكة',
        'agency.offers.t': 'عروض الشركاء', 'agency.offers.d': 'عروض يمكنك تقديمها لعملائك',
        'developer.portal.t': 'ادخل إلى البوابة', 'developer.portal.d': 'مسجّل بالفعل؟ سجّل الدخول',
        'agency.portal.t': 'ادخل إلى البوابة', 'agency.portal.d': 'مسجّل بالفعل؟ سجّل الدخول',
        'agency.alt': 'وسيط مستقل؟ قدّم طلبك هنا',
        'sub.buy': 'أريد الشراء', 'sub.sell': 'أريد البيع',
        'buy.search': 'ابحث عن عقارات', 'buy.go': 'ابحث في {n} عقارًا', 'buy.go0': 'ابحث عن عقارات', 'buy.popular': 'الأكثر طلبًا', 'buy.featured': 'مميّز الآن', 'buy.live': 'عقارًا متاحًا',
        'f.loc': 'الموقع أو المشروع', 'f.loc.ph': 'المنطقة أو المشروع', 'f.type': 'نوع العقار', 'f.beds': 'غرف النوم', 'f.price': 'أقصى سعر (درهم)', 'q.off': 'على الخارطة', 'q.ready': 'جاهز',
        'sell.t': 'هل تريد بيع عقارك؟', 'sell.d': 'انضم إلى الشبكة ودع الوكالات والمطوّرين يعرضونه على مشترين مؤهَّلين.', 'sell.a': 'ابدأ الآن' },
      fa: { 'developer.t': 'من سازنده‌ام', 'agency.t': 'من آژانس هستم', 'buyer.t': 'می‌خواهم بخرم', 'seller.t': 'می‌خواهم بفروشم', 'rent.t': 'برای اجاره اینجا هستم', 'developer.s': 'سازنده', 'agency.s': 'آژانس', 'buyer.s': 'خرید', 'seller.s': 'فروش', 'rent.s': 'اجاره', 'buyer.d': 'ملک یا سرمایه‌گذاری بعدی‌تان را پیدا کنید.', 'seller.d': 'بگذارید آژانس‌ها ملک شما را معرفی کنند.', 'buyer.lead': 'پروژه‌های فعال را جست‌وجو کنید یا روی نقشه پیدا کنید.', 'seller.lead': 'آژانس‌ها و سازندگان شریک، ملک شما را به خریداران واجد شرایط معرفی می‌کنند.', 'seller.list.t': 'ملک خود را ثبت کنید', 'seller.list.d': 'به شبکه بپیوندید', 'deck.all': 'همهٔ ملک‌ها', 'rent.go': 'جستجوی اجاره', 'rent.featured': 'پروژه‌های منتخب · اجاره‌ها به‌زودی', 'person.lead': 'پروژه‌های موجود را ببینید، روی نقشه پیدا کنید یا ملک خودتان را عرضه کنید.', 'person.browse.t': 'مرور ملک‌ها', 'person.browse.d': 'پیش‌فروش و آماده، مرتب‌شده بر اساس سازنده', 'person.map.t': 'پیدا کردن روی نقشه', 'person.map.d': 'هر پروژه بر اساس موقعیت', 'person.sell.t': 'فروش ملک شما', 'person.sell.d': 'آژانس‌های همکار آن را عرضه می‌کنند', 'rent.d': 'خانه‌ی اجاره‌ای در دبی پیدا کنید.', 'rent.lead': 'خانه‌ی اجاره‌ای پیدا کنید یا ملک خود را برای اجاره بگذارید.', 'rent.browse.t': 'مرور اجاره‌ها', 'rent.browse.d': 'خانه‌های اجاره‌ای در سراسر دبی', 'rent.list.t': 'ثبت ملک برای اجاره', 'rent.list.d': 'برای مالکان و آژانس‌ها', 'back': 'بازگشت', 'group.offer.t': "ملک عرضه می‌کنم", 'group.offer.s': "عرضه می‌کنم", 'group.offer.d': "سازنده، آژانس و مالک", 'group.find.t': "دنبال ملک می‌گردم", 'group.find.s': "جستجو می‌کنم", 'group.find.d': "خرید یا اجاره در دبی", 'group.more': "نمایش کارت‌های نقش", 'group.nav': "نقش خود را انتخاب کنید", 'f.by': "عرضه‌کننده", 'new': 'جدید',
        title: 'شبکه‌ی املاک<br><em>دبی.</em>', lead: 'شما کدام هستید؟', language: 'زبان', loading: 'در حال بارگذاری…',
        'developer.d': 'پروژه‌هایتان را به خریداران و آژانس‌های همکار معرفی کنید.',
        'agency.d': 'آگهی‌هایتان را عرضه کنید و با سازندگان همکاری کنید.',
        'person.t': 'خریدار یا فروشنده', 'person.d': 'ملک بعدی‌تان را پیدا کنید یا ملکتان را بفروشید.',
        'developer.lead': 'به خریداران، سرمایه‌گذاران و آژانس‌های همکار برسید.', 'agency.lead': 'ملک عرضه کنید و با سازندگان همکاری کنید.',
        'developer.register.t': 'ثبت شرکت شما', 'developer.register.d': 'پروفایل سازنده بسازید',
        'agency.register.t': 'ثبت آژانس شما', 'agency.register.d': 'پروفایل آژانس بسازید',
        'developer.offers.t': 'پیشنهادهای همکاری', 'developer.offers.d': 'پیشنهادهای موجود در شبکه را ببینید',
        'agency.offers.t': 'پیشنهادهای همکاری', 'agency.offers.d': 'پیشنهادهایی که می‌توانید به مشتریانتان ارائه دهید',
        'developer.portal.t': 'ورود به پورتال', 'developer.portal.d': 'قبلاً ثبت‌نام کرده‌اید؟ وارد شوید',
        'agency.portal.t': 'ورود به پورتال', 'agency.portal.d': 'قبلاً ثبت‌نام کرده‌اید؟ وارد شوید',
        'agency.alt': 'مشاور مستقل هستید؟ از اینجا درخواست دهید',
        'sub.buy': 'می‌خواهم بخرم', 'sub.sell': 'می‌خواهم بفروشم',
        'buy.search': 'جستجوی ملک', 'buy.go': 'جستجو در {n} ملک', 'buy.go0': 'جستجوی ملک', 'buy.popular': 'پرطرفدار', 'buy.featured': 'منتخب این لحظه', 'buy.live': 'ملک فعال',
        'f.loc': 'محل یا پروژه', 'f.loc.ph': 'منطقه یا پروژه', 'f.type': 'نوع ملک', 'f.beds': 'تعداد خواب', 'f.price': 'حداکثر قیمت (درهم)', 'q.off': 'پیش‌فروش', 'q.ready': 'آماده',
        'sell.t': 'می‌خواهید ملکتان را بفروشید؟', 'sell.d': 'به شبکه بپیوندید تا آژانس‌ها و سازندگان آن را به خریداران واقعی معرفی کنند.', 'sell.a': 'شروع کنید' },
      ru: { 'developer.t': 'Я девелопер', 'agency.t': 'Я агентство', 'buyer.t': 'Я покупаю', 'seller.t': 'Я продаю', 'rent.t': 'Я хочу арендовать', 'developer.s': 'Девелопер', 'agency.s': 'Агентство', 'buyer.s': 'Купить', 'seller.s': 'Продать', 'rent.s': 'Аренда', 'buyer.d': 'Найдите свой следующий дом или инвестицию.', 'seller.d': 'Пусть агентства представят ваш объект.', 'buyer.lead': 'Ищите действующие проекты или смотрите их на карте.', 'seller.lead': 'Партнёрские агентства и девелоперы представят ваш объект проверенным покупателям.', 'seller.list.t': 'Разместить объект', 'seller.list.d': 'Присоединяйтесь к сети', 'deck.all': 'Вся недвижимость', 'rent.go': 'Искать аренду', 'rent.featured': 'Избранные проекты · аренда скоро', 'person.lead': 'Смотрите проекты, находите их на карте или разместите свою недвижимость.', 'person.browse.t': 'Смотреть объекты', 'person.browse.d': 'Off-plan и готовые, по рейтингу застройщика', 'person.map.t': 'Найти на карте', 'person.map.d': 'Каждый проект по расположению', 'person.sell.t': 'Продать недвижимость', 'person.sell.d': 'Партнёрские агентства представят её покупателям', 'rent.d': 'Найдите жильё в аренду в Дубае.', 'rent.lead': 'Найдите жильё в аренду или разместите своё.', 'rent.browse.t': 'Смотреть аренду', 'rent.browse.d': 'Жильё в аренду по всему Дубаю', 'rent.list.t': 'Разместить в аренду', 'rent.list.d': 'Для собственников и агентств', 'back': 'Назад', 'group.offer.t': "Я предлагаю недвижимость", 'group.offer.s': "Предлагаю", 'group.offer.d': "Застройщики, агентства и владельцы", 'group.find.t': "Я ищу недвижимость", 'group.find.s': "Ищу", 'group.find.d': "Купить или арендовать в Дубае", 'group.more': "показать карточки ролей", 'group.nav': "Выберите роль", 'f.by': "Кем размещено", 'new': 'Новое',
        title: 'Сеть недвижимости<br><em>Дубая.</em>', lead: 'Кто вы?', language: 'Язык', loading: 'Загрузка…',
        'developer.d': 'Представьте свои проекты покупателям и партнёрам-агентствам.',
        'agency.d': 'Размещайте объекты и сотрудничайте с застройщиками.',
        'person.t': 'Покупатель или продавец', 'person.d': 'Найдите следующий объект или продайте свой.',
        'developer.lead': 'Выходите на покупателей, инвесторов и агентства-партнёры.', 'agency.lead': 'Размещайте объекты и работайте с застройщиками.',
        'developer.register.t': 'Зарегистрировать компанию', 'developer.register.d': 'Создайте профиль застройщика',
        'agency.register.t': 'Зарегистрировать агентство', 'agency.register.d': 'Создайте профиль агентства',
        'developer.offers.t': 'Предложения партнёров', 'developer.offers.d': 'Смотрите предложения, уже доступные в сети',
        'agency.offers.t': 'Предложения партнёров', 'agency.offers.d': 'Предложения для ваших клиентов',
        'developer.portal.t': 'Войти в портал', 'developer.portal.d': 'Уже зарегистрированы? Войдите',
        'agency.portal.t': 'Войти в портал', 'agency.portal.d': 'Уже зарегистрированы? Войдите',
        'agency.alt': 'Независимый агент? Подайте заявку здесь',
        'sub.buy': 'Хочу купить', 'sub.sell': 'Хочу продать',
        'buy.search': 'Поиск объектов', 'buy.go': 'Искать среди {n} объектов', 'buy.go0': 'Искать объекты', 'buy.popular': 'Популярное', 'buy.featured': 'Сейчас в подборке', 'buy.live': 'объектов в продаже',
        'f.loc': 'Район или проект', 'f.loc.ph': 'Район или проект', 'f.type': 'Тип объекта', 'f.beds': 'Спальни', 'f.price': 'Макс. цена (AED)', 'q.off': 'Новостройки', 'q.ready': 'Готовые',
        'sell.t': 'Хотите продать недвижимость?', 'sell.d': 'Присоединяйтесь к сети: агентства и застройщики покажут её проверенным покупателям.', 'sell.a': 'Начать' },
      ur: { 'developer.t': 'میں ڈیولپر ہوں', 'agency.t': 'میں ایجنسی ہوں', 'buyer.t': 'میں خریدار ہوں', 'seller.t': 'میں بیچنا چاہتا ہوں', 'rent.t': 'میں کرائے کے لیے آیا ہوں', 'developer.s': 'ڈیولپر', 'agency.s': 'ایجنسی', 'buyer.s': 'خریدیں', 'seller.s': 'بیچیں', 'rent.s': 'کرایہ', 'buyer.d': 'اپنی اگلی پراپرٹی یا سرمایہ کاری تلاش کریں۔', 'seller.d': 'ایجنسیوں کو آپ کی پراپرٹی پیش کرنے دیں۔', 'buyer.lead': 'دستیاب پروجیکٹس تلاش کریں یا نقشے پر دیکھیں۔', 'seller.lead': 'شراکت دار ایجنسیاں اور ڈیولپرز آپ کی پراپرٹی اہل خریداروں کو دکھاتے ہیں۔', 'seller.list.t': 'اپنی پراپرٹی درج کریں', 'seller.list.d': 'نیٹ ورک میں شامل ہوں', 'deck.all': 'تمام پراپرٹیز', 'rent.go': 'کرایے تلاش کریں', 'rent.featured': 'منتخب منصوبے · کرایے جلد دستیاب', 'person.lead': 'دستیاب منصوبے دیکھیں، نقشے پر تلاش کریں، یا اپنی جائیداد پیش کریں۔', 'person.browse.t': 'جائیدادیں دیکھیں', 'person.browse.d': 'آف پلان اور تیار، ڈویلپر کے مطابق ترتیب', 'person.map.t': 'نقشے پر تلاش کریں', 'person.map.d': 'ہر منصوبہ مقام کے مطابق', 'person.sell.t': 'اپنی جائیداد بیچیں', 'person.sell.d': 'شراکت دار ایجنسیاں اسے پیش کریں گی', 'rent.d': 'دبئی میں کرائے کا گھر تلاش کریں۔', 'rent.lead': 'کرائے کا گھر تلاش کریں یا اپنی جائیداد کرائے کے لیے پیش کریں۔', 'rent.browse.t': 'کرائے کی جائیدادیں', 'rent.browse.d': 'دبئی بھر میں کرائے کے گھر', 'rent.list.t': 'کرائے کے لیے پیش کریں', 'rent.list.d': 'مالکان اور ایجنسیوں کے لیے', 'back': 'واپس', 'group.offer.t': "میں جائیداد پیش کرتا ہوں", 'group.offer.s': "پیش کرتا ہوں", 'group.offer.d': "ڈویلپرز، ایجنسیاں اور مالکان", 'group.find.t': "میں جائیداد تلاش کر رہا ہوں", 'group.find.s': "تلاش کر رہا ہوں", 'group.find.d': "دبئی میں خریدیں یا کرائے پر لیں", 'group.more': "کردار کے کارڈ دکھائیں", 'group.nav': "اپنا کردار منتخب کریں", 'f.by': "پیش کنندہ", 'new': 'نیا',
        title: 'دبئی کا پراپرٹی<br><em>نیٹ ورک۔</em>', lead: 'آپ کون ہیں؟', language: 'زبان', loading: 'لوڈ ہو رہا ہے…',
        'developer.d': 'اپنے منصوبے خریداروں اور ایجنسی شراکت داروں کے سامنے پیش کریں۔',
        'agency.d': 'اپنی لسٹنگز شائع کریں اور ڈویلپرز کے ساتھ شراکت کریں۔',
        'person.t': 'خریدار یا فروخت کنندہ', 'person.d': 'اپنی اگلی پراپرٹی تلاش کریں یا اپنی پراپرٹی فروخت کریں۔',
        'developer.lead': 'خریداروں، سرمایہ کاروں اور ایجنسی شراکت داروں تک پہنچیں۔', 'agency.lead': 'پراپرٹیز شائع کریں اور ڈویلپرز کے ساتھ شراکت کریں۔',
        'developer.register.t': 'اپنی کمپنی رجسٹر کریں', 'developer.register.d': 'ڈویلپر پروفائل بنائیں',
        'agency.register.t': 'اپنی ایجنسی رجسٹر کریں', 'agency.register.d': 'ایجنسی پروفائل بنائیں',
        'developer.offers.t': 'شراکتی پیشکشیں', 'developer.offers.d': 'نیٹ ورک میں موجود پیشکشیں دیکھیں',
        'agency.offers.t': 'شراکتی پیشکشیں', 'agency.offers.d': 'وہ پیشکشیں جو آپ اپنے کلائنٹس کو دکھا سکتے ہیں',
        'developer.portal.t': 'پورٹل میں داخل ہوں', 'developer.portal.d': 'پہلے سے رجسٹرڈ ہیں؟ سائن اِن کریں',
        'agency.portal.t': 'پورٹل میں داخل ہوں', 'agency.portal.d': 'پہلے سے رجسٹرڈ ہیں؟ سائن اِن کریں',
        'agency.alt': 'آزاد ایجنٹ؟ یہاں درخواست دیں',
        'sub.buy': 'میں خریدنا چاہتا ہوں', 'sub.sell': 'میں فروخت کرنا چاہتا ہوں',
        'buy.search': 'پراپرٹی تلاش کریں', 'buy.go': '{n} پراپرٹیز میں تلاش کریں', 'buy.go0': 'پراپرٹی تلاش کریں', 'buy.popular': 'مقبول', 'buy.featured': 'ابھی نمایاں', 'buy.live': 'پراپرٹیز دستیاب',
        'f.loc': 'مقام یا پروجیکٹ', 'f.loc.ph': 'علاقہ یا پروجیکٹ', 'f.type': 'پراپرٹی کی قسم', 'f.beds': 'بیڈ رومز', 'f.price': 'زیادہ سے زیادہ قیمت (درہم)', 'q.off': 'آف پلان', 'q.ready': 'تیار',
        'sell.t': 'اپنی پراپرٹی فروخت کرنا چاہتے ہیں؟', 'sell.d': 'نیٹ ورک میں شامل ہوں تاکہ ایجنسیاں اور ڈویلپرز اسے اہل خریداروں تک پہنچائیں۔', 'sell.a': 'شروع کریں' },
      zh: { 'developer.t': '我是开发商', 'agency.t': '我是中介', 'buyer.t': '我想买房', 'seller.t': '我想卖房', 'rent.t': '我想租房', 'developer.s': '开发商', 'agency.s': '中介', 'buyer.s': '买房', 'seller.s': '卖房', 'rent.s': '租房', 'buyer.d': '找到您的下一处住宅或投资。', 'seller.d': '让中介为您展示房产。', 'buyer.lead': '搜索在售项目，或在地图上查找。', 'seller.lead': '合作中介和开发商会向合格买家展示您的房产。', 'seller.list.t': '发布您的房产', 'seller.list.d': '加入网络', 'deck.all': '全部房产', 'rent.go': '搜索租赁', 'rent.featured': '精选项目 · 租赁即将开放', 'person.lead': '浏览在售项目、在地图上查看，或发布您自己的房产。', 'person.browse.t': '浏览房产', 'person.browse.d': '期房与现房，按开发商排名', 'person.map.t': '在地图上查找', 'person.map.d': '按位置查看每个项目', 'person.sell.t': '出售您的房产', 'person.sell.d': '由合作中介向买家推介', 'rent.d': '在迪拜找到出租房源。', 'rent.lead': '寻找出租房源，或发布您的出租房产。', 'rent.browse.t': '浏览租赁', 'rent.browse.d': '迪拜各地的出租房源', 'rent.list.t': '发布出租', 'rent.list.d': '面向业主和中介', 'back': '返回', 'group.offer.t': "我提供房产", 'group.offer.s': "我提供", 'group.offer.d': "开发商、中介与业主", 'group.find.t': "我在找房产", 'group.find.s': "我在找", 'group.find.d': "在迪拜购买或租赁", 'group.more': "显示角色卡片", 'group.nav': "选择您的身份", 'f.by': "发布方", 'new': '新',
        title: '迪拜房地产<br><em>网络。</em>', lead: '您是哪一类用户？', language: '语言', loading: '加载中…',
        'developer.d': '向买家和代理机构合作伙伴介绍您的项目。',
        'agency.d': '发布房源，并与开发商合作。',
        'person.t': '买家或卖家', 'person.d': '找到您的下一处房产，或出售您的房产。',
        'developer.lead': '触达买家、投资者和代理机构合作伙伴。', 'agency.lead': '发布房源，并与开发商合作。',
        'developer.register.t': '注册您的公司', 'developer.register.d': '创建开发商档案',
        'agency.register.t': '注册您的中介公司', 'agency.register.d': '创建中介档案',
        'developer.offers.t': '合作优惠', 'developer.offers.d': '查看网络中已有的优惠',
        'agency.offers.t': '合作优惠', 'agency.offers.d': '可向您的客户推荐的优惠',
        'developer.portal.t': '进入门户', 'developer.portal.d': '已注册？请登录',
        'agency.portal.t': '进入门户', 'agency.portal.d': '已注册？请登录',
        'agency.alt': '独立经纪人？在此申请',
        'sub.buy': '我要买', 'sub.sell': '我要卖',
        'buy.search': '搜索房产', 'buy.go': '搜索 {n} 套房产', 'buy.go0': '搜索房产', 'buy.popular': '热门', 'buy.featured': '当前精选', 'buy.live': '套房源在售',
        'f.loc': '区域或项目', 'f.loc.ph': '社区或项目', 'f.type': '房产类型', 'f.beds': '卧室', 'f.price': '最高价格（AED）', 'q.off': '期房', 'q.ready': '现房',
        'sell.t': '想出售您的房产？', 'sell.d': '加入网络，让中介和开发商向合格买家推介您的房产。', 'sell.a': '立即开始' }
    }
  },
  /* dialogActions ("Find on map" fallback) intentionally OFF: a map button appears only when the data has its own link. To re-enable: dialogActions: { dialog: '.dba-dialog', info: 'article > div', title: 'h2', area: '.dba-area', button: 'a.dba-button', fallbackMap: { label: 'Find on map', city: 'Dubai' } } */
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
