import type { TeamSkillsTranslations } from './types_team_skills'

/** Arabic counts: one and two have their own words, 3 to 10 take the plural, and the rest the
 *  singular. */
function counted(count: number, one: string, two: string, few: string, many: string) {
  if (count === 1) {
    return one
  }

  if (count === 2) {
    return two
  }

  const tens = count % 100

  return `${count} ${tens >= 3 && tens <= 10 ? few : many}`
}

const skills = (count: number) => counted(count, 'مهارة واحدة', 'مهارتان', 'مهارات', 'مهارة')
const agents = (count: number) => counted(count, 'وكيل واحد', 'وكيلان', 'وكلاء', 'وكيلًا')

// Hermes Market, the Team Skills directory and the skill sheet, wired into ar.ts as `catalog.team`.
export const arTeamSkills: TeamSkillsTranslations = {
  market: {
    subtitle: 'تصفّح الإضافات والمهارات من الكتالوج ومن مؤسستك.',
    scopes: { all: 'الكل', plugins: 'الإضافات', skills: 'المهارات' },
    scopesLabel: 'عرض',
    search: 'البحث في الإضافات والمهارات',
    openSearch: 'بحث',
    closeSearch: 'إغلاق البحث',
    about: section => `حول ${section}`,
    plugins: 'الإضافات',
    pluginsInfo: 'وسّع Hermes بمزوّدي النماذج وأدوات سطح المكتب وبيئات التشغيل المعزولة.',
    viewAllPlugins: 'عرض كل الإضافات',
    officialBy: { before: 'من تطوير وصيانة', after: '.' },
    skills: 'المهارات',
    skillsInfo: 'أدلة عمل ومسارات قابلة لإعادة الاستخدام من مؤسستك ومن المجتمع.',
    teamInfo: 'مهارات موثوقة شاركها زملاؤك في المؤسسة.',
    viewAllTeam: (organization, count) =>
      `عرض كل ${organization ? `مهارات ${organization}` : 'مهارات الفريق'}${count === null ? '' : ` (${count})`}`,
    mostInstalled: organization => (organization ? `الأكثر تثبيتًا في ${organization} (#1)` : 'الأكثر تثبيتًا (#1)'),
    mostUsed: organization => (organization ? `الأكثر استخدامًا في ${organization} (#1)` : 'الأكثر استخدامًا (#1)'),
    community: 'مهارات المجتمع',
    communityInfo: 'مهارات مفتوحة ورائجة ينشرها مجتمع Hermes.',
    viewAllCommunity: 'عرض كل مهارات المجتمع',
    noMatches: query => `لا توجد إضافات أو مهارات تطابق «${query}».`
  },
  usage: {
    members: count => counted(count, 'زميل واحد', 'زميلان', 'زملاء', 'زميلًا'),
    installs: count => counted(count, 'عملية تثبيت واحدة', 'عمليتا تثبيت', 'عمليات تثبيت', 'عملية تثبيت'),
    membersAtLeast: count => `${count}+ زميلًا`,
    installsAtLeast: count => `${count}+ عملية تثبيت`
  },
  directory: {
    title: 'مهارات الفريق',
    skillsCrumb: 'المهارات',
    views: { yours: 'مهاراتك', team: 'مهارات الفريق', community: 'المجتمع' },
    viewsLabel: 'مصدر المهارات',
    subtitle: organization =>
      organization ? `مهارات جاهزة للاستخدام شاركها زملاؤك في ${organization}.` : 'مهارات جاهزة للاستخدام شاركها زملاؤك.',
    share: 'مشاركة مهارة',
    shareChoose: 'اختر مهارة لمشاركتها',
    shareEmpty: 'ليس لدى هذا الوكيل مهارات خاصة به لمشاركتها بعد.',
    search: 'ابحث في المهارات أو المواضيع أو الزملاء',
    installFilterLabel: 'التصفية حسب التثبيت',
    filters: {
      all: 'الكل',
      installed: 'المثبّتة',
      notInstalled: 'غير المثبّتة',
      update: 'يتوفر تحديث',
      local: 'نسخة محلية',
      retired: 'الموقوفة'
    },
    allStatuses: 'كل الحالات',
    allCategories: 'كل الفئات',
    statusChip: status => `الحالة: ${status}`,
    removeFilter: filter => `إزالة عامل التصفية: ${filter}`,
    clearAll: 'مسح الكل',
    attention: 'يحتاج إلى انتباهك',
    updates: count => counted(count, 'تحديث واحد متاح', 'تحديثان متاحان', 'تحديثات متاحة', 'تحديثًا متاحًا'),
    popular: organization => (organization ? `الرائجة في ${organization}` : 'الرائجة في فريقك'),
    popularNote: (limit, threshold) => `أكثر ${limit} تثبيتًا (${threshold})`,
    popularUsedNote: (limit, threshold) => `أكثر ${limit} استخدامًا (${threshold})`,
    previous: 'السابق',
    next: 'التالي',
    allSkills: 'كل المهارات',
    matchingSkills: 'المهارات المطابقة',
    skillCount: skills,
    sort: label => `الترتيب: ${label}`,
    sorts: { used: 'الأكثر استخدامًا', installed: 'الأكثر تثبيتًا', newest: 'الأحدث' },
    noMatches: 'لا توجد مهارات تطابق عوامل التصفية هذه.',
    empty: 'لا توجد مهارات للفريق بعد',
    emptyHint: 'ستظهر هنا المهارات التي يشاركها زملاؤك.',
    loadFailed: 'تعذّر تحميل مهارات الفريق.',
    yoursSubtitle: 'مهارات هذا الوكيل. شغّل كل مهارة أو أوقفها من هنا.',
    browse: 'تصفّح حسب الفئة',
    categoryCount: count => counted(count, 'فئة واحدة', 'فئتان', 'فئات', 'فئة'),
    uncategorized: 'بلا فئة',
    elsewhere: count => `عرض ${counted(count, 'نتيجة واحدة', 'نتيجتين', 'نتائج', 'نتيجة')} في الفئات الأخرى`
  },
  categories: {
    title: 'الفئات',
    find: 'ابحث عن فئة…',
    noMatches: 'لا توجد فئات مطابقة',
    selected: count => `المحدَّد: ${count}`,
    selectSome: 'اختر فئة واحدة أو أكثر',
    show: count => `عرض ${skills(count)}`,
    clear: 'مسح',
    more: (first, more) => `${first} +${more}`,
    groups: {
      company: 'على مستوى الشركة',
      build: 'البناء والإطلاق',
      market: 'دخول السوق',
      operations: 'العمليات والحوكمة',
      other: 'أخرى'
    },
    areas: {
      allOrg: 'المؤسسة كلها',
      engineering: 'الهندسة',
      product: 'المنتج',
      design: 'التصميم',
      marketing: 'التسويق',
      sales: 'المبيعات ودخول السوق',
      support: 'دعم العملاء',
      finance: 'المالية والعمليات',
      people: 'الموارد البشرية',
      legal: 'الشؤون القانونية والأمن'
    }
  },
  card: {
    open: name => `فتح ${name}`,
    rank: rank => `#${rank}`,
    you: 'أنت',
    update: version => `تحديث إلى v${version}`,
    reinstall: 'إعادة التثبيت',
    status: {
      published: 'منشورة',
      unpublished: 'أُلغي نشرها',
      takenDown: 'محجوبة',
      localCopy: 'نسخة محلية',
      removed: 'أُزيلت',
      pending: 'قيد التنفيذ',
      unavailable: 'غير متاحة'
    },
    installedVersion: version => `مثبّتة · v${version}`,
    version: version => `v${version}`
  },
  sheet: {
    sharedBy: 'شاركها',
    hidden: 'هذه المهارة مخفية ولا تقبل عمليات تثبيت جديدة.',
    hiddenBy: {
      you: 'ألغيتَ نشرها.',
      author: 'ألغى مؤلفها نشرها.',
      admin: 'ألغى أحد المشرفين نشرها.',
      takenDown: 'حجبها أحد المشرفين.'
    },
    reason: reason => `السبب: «${reason}»`,
    quote: text => `«${text}»`,
    about: 'نبذة',
    showMore: 'عرض المزيد',
    showLess: 'عرض أقل',
    meta: { version: 'الإصدار', published: 'تاريخ النشر', requirements: 'المتطلبات', team: 'الفريق' },
    latest: version => `v${version} (الأحدث)`,
    securityChecks: 'فحوص الأمان',
    passed: count => `الناجحة: ${count}`,
    passedOf: (passed, total) => `الناجحة: ${passed} من ${total}`,
    checkStatus: { passed: 'ناجح', failed: 'فاشل', unknown: 'لم يُفحص' },
    versionHistory: 'سجل الإصدارات',
    versionCount: count => counted(count, 'إصدار واحد', 'إصداران', 'إصدارات', 'إصدارًا'),
    viewing: 'المعروض',
    advanced: 'متقدم',
    advancedNote: 'التفاصيل التقنية والمصدر',
    contentHash: 'بصمة المحتوى',
    copyHash: 'نسخ بصمة المحتوى',
    activity: 'النشاط',
    activityCount: count => counted(count, 'نشاط واحد', 'نشاطان', 'أنشطة', 'نشاطًا'),
    activityKinds: {
      published: 'نُشرت',
      unpublished: 'أُلغي نشرها',
      taken_down: 'حُجبت',
      restored: 'استُعيدت'
    },
    by: name => `بواسطة ${name}`,
    byYou: 'بواسطتك',
    byRole: { author: 'بواسطة المؤلف', admin: 'بواسطة أحد المشرفين' },
    install: 'تثبيت المهارة',
    installFor: count => `التثبيت لـ ${agents(count)}`,
    installForAll: 'التثبيت لكل الوكلاء',
    updateTo: version => `تحديث إلى v${version}`,
    reinstall: 'إعادة تثبيت المهارة',
    saveAccess: 'حفظ وصول الوكلاء',
    uninstall: 'إلغاء التثبيت',
    uninstallAll: 'إلغاء التثبيت من كل الوكلاء',
    blocked: status => `التثبيت محظور. حالة المهارة الآن: ${status}`,
    unavailableTitle: 'المهارة غير متاحة',
    unavailableBody: 'لم تعد هذه المهارة متاحة في دليل مؤسستك. لا يستطيع الأعضاء رؤية المهارات المحجوبة ولا أسباب حجبها.',
    close: 'إغلاق',
    loadFailed: 'تعذّر تحميل تفاصيل هذه المهارة.'
  },
  agents: {
    title: 'الوكلاء',
    canUse: skill => `الوكلاء الذين يمكنهم استخدام ${skill}`,
    none: 'لم يُحدَّد أي وكيل بعد',
    choose: 'اختيار الوكلاء',
    scopedTo: names => `مقتصرة على: ${names}`,
    count: agents,
    all: 'كل الوكلاء',
    applyAll: 'التطبيق على كل الوكلاء',
    applyAllHint: 'كل الوكلاء الذين لديك الآن',
    selectToInstall: 'اختر وكيلًا واحدًا على الأقل قبل التثبيت.',
    selectToSave: 'اختر وكيلًا واحدًا على الأقل قبل الحفظ.',
    unavailable: 'مهارات الفريق غير متاحة لهذا الوكيل.',
    checking: 'جارٍ التحقق…',
    local: 'لديه نسخته الخاصة من مهارة بهذا الاسم.',
    needsReview: 'تحتاج إلى مراجعة قبل تثبيتها.',
    failed: (agent, reason) => `${agent}: ${reason}`,
    partial: 'تعذّر تغيير بعض الوكلاء',
    saved: 'حُفظ وصول الوكلاء'
  },
  manage: {
    menu: 'إدارة المهارة',
    back: 'العودة إلى المهارة',
    roles: { author: 'إجراء المؤلف', admin: 'إجراء المشرف' },
    by: 'شاركها',
    willBe: 'هذه المهارة:',
    recorded: 'يُدوَّن في سجل النشاط',
    cancel: 'إلغاء',
    steps: {
      unpublish: {
        title: 'إلغاء نشر المهارة',
        body: '',
        effects: ['ستُزال من الدليل الرئيسي.', 'لن تقبل عمليات تثبيت جديدة.'],
        note: 'تبقى عمليات التثبيت الحالية وسجل الإصدارات محفوظة. يمكنك إعادة إتاحتها في أي وقت.',
        reasonLabel: 'سبب إلغاء النشر',
        reasonPlaceholder: 'مثال: نحدّث القالب وفق معايير الربع الرابع…',
        reasonRequired: 'يلزم ذكر سبب لإلغاء نشر هذه المهارة',
        confirm: 'إلغاء النشر',
        done: 'أُلغي نشر المهارة'
      },
      takedown: {
        title: 'حجب المهارة',
        body: '',
        effects: ['ستُزال من الدليل الرئيسي.', 'لن تقبل عمليات تثبيت جديدة.'],
        note: 'يبقى سجل الإصدارات محفوظًا لأغراض التدقيق. يمكنك استعادة المهارة بعد حل المشكلة.',
        reasonLabel: 'سبب الحجب',
        reasonPlaceholder: 'مثال: تكشف بيانات اعتماد أو بيانات خاصة…',
        reasonRequired: 'يلزم ذكر سبب لحجب هذه المهارة',
        confirm: 'حجب',
        done: 'حُجبت المهارة'
      },
      restore: {
        title: 'استعادة المهارة',
        body: '',
        effects: ['ستعود إلى الدليل الرئيسي.', 'ستقبل عمليات تثبيت جديدة.'],
        note: '',
        reasonLabel: 'سبب الاستعادة',
        reasonPlaceholder: 'مثال: أزال المطوّر بيانات الاعتماد المضمّنة في الشيفرة',
        reasonRequired: 'يلزم ذكر سبب لاستعادة هذه المهارة',
        confirm: 'استعادة',
        done: 'استُعيدت المهارة'
      },
      publish: {
        title: 'نشر المهارة',
        body: 'ستعود هذه المهارة إلى الدليل الرئيسي وسيتمكن كل المستخدمين من تثبيتها.',
        effects: [],
        note: 'يدوّن سجل النشاط أنها نُشرت من جديد.',
        reasonLabel: '',
        reasonPlaceholder: '',
        reasonRequired: '',
        confirm: 'نشر',
        done: 'نُشرت المهارة'
      }
    },
    reasonTooLong: 'هذا السبب طويل جدًا. اختصره ثم حاول مرة أخرى.',
    changed: 'تغيّرت هذه المهارة أثناء عرضك لها. هذه أحدث حالة لها.',
    denied: 'غير مسموح لك بهذا الإجراء على هذه المهارة.',
    gone: 'لم تعد هذه المهارة متاحة.',
    signIn: 'انتهت صلاحية تسجيل دخولك. سجّل الدخول مجددًا ثم حاول مرة أخرى.',
    unavailable: 'يتعذّر الوصول إلى مهارات الفريق الآن. حاول مجددًا بعد قليل.',
    failed: 'لم يكتمل ذلك. حاول مرة أخرى.'
  }
}
