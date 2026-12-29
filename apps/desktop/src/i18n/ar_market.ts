import type { MarketTranslations } from './en_market'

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

export const arMarket: MarketTranslations = {
  subtitle: 'اكتشف مهارات تعلّم وكيلك مهام جديدة وإضافات تمنح Hermes أدوات جديدة.',
  home: {
    prompt: 'كيف تريد أن تساعدك مهارة أو إضافة؟',
    more: 'المزيد',
    moreFilters: 'مزيد من المرشحات',
    sharedBy: 'تمت المشاركة بواسطة',
    backToFilters: 'العودة إلى عوامل التصفية',
    installation: 'التثبيت',
    any: 'الكل',
    tier: 'فئة الإضافة',
    source: 'مصدر المهارة',
    localSearch: 'بحث محلي في الكتالوج',
    conversation: 'البحث في السوق',
    sidebar: 'فتح في الشريط الجانبي',
    followUp: 'اطرح سؤالًا آخر…',
    resources: 'موارد هذا البحث',
    notice: 'يرسل البحث سؤالك والنتائج العامة إلى النموذج الذي أعددته.',
    thinking: 'جارٍ البحث في الفهرس…',
    blocked: 'تمنع سياسة مؤسستك استخدام هذا النموذج. يمكنك البحث محليًا.',
    failed: 'البحث الذكي غير متاح. لا يزال البحث المحلي يعمل.',
    assetTool: (medium, name) => `جرّب ${name} لإنشاء محتوى ${medium}.`,
    resultsFor: title => `نتائج البحث عن «${title}»`,
    viewSkill: 'عرض المهارة',
    viewPlugin: 'عرض الإضافة',
    tool: 'أداة',
    server: 'خادم MCP',
    connector: 'موصّل',
    viewTool: 'عرض الأدوات',
    viewMcp: 'عرض MCP',
    viewConnector: 'عرض الموصّل',
    quality: 'تحسينات يومية',
    qualityInfo: 'اكتشف أدوات واختصارات وطرقًا لتخصيص Hermes.',
    community: 'إضافات المجتمع والإضافات الموثّقة',
    communityInfo: 'اكتشف إضافات المجتمع والمطورين الموثّقين.',
    submit: 'هل تريد إرسال إضافة أو مهارة؟',
    seeSkills: 'عرض كل المهارات'
  },
  scopes: { all: 'الكل', plugins: 'الإضافات', skills: 'المهارات' },
  scopesLabel: 'عرض',
  openSearch: 'بحث',
  types: { skill: 'مهارة', plugin: 'إضافة' },
  by: name => `بواسطة ${name}`,
  examples: {
    email: 'ابحث عن رسائل البريد التي تحتاج إلى رد',
    test: 'اعرف سبب فشل أحد الاختبارات',
    sources: 'ابحث عن مصادر تدعم معلومة',
    notes: 'نظّم ملاحظاتي في Obsidian',
    chat: 'ابحث عن شيء من محادثة سابقة',
    model: 'أنشئ نموذجًا ثلاثي الأبعاد في Blender'
  },
  skillsInfo: 'مهام قابلة للتكرار تمت مشاركتها معك أو نشرها من قِبل مجتمع Hermes.',
  community: 'مهارات المجتمع',
  communityInfo: 'مهارات مفتوحة ورائجة ينشرها مجتمع Hermes.',
  noMatches: query => `لا توجد إضافات أو مهارات تطابق «${query}».`,
  directory: {
    views: { yours: 'مهاراتك', community: 'المجتمع' },
    viewsLabel: 'مصدر المهارات',
    yoursSubtitle: 'مهارات هذا الوكيل. شغّل كل مهارة أو أوقفها من هنا.'
  },
  yours: {
    originLabel: 'التصفية حسب مصدر المهارة',
    own: 'مهاراتك',
    all: 'الكل',
    removeFilter: filter => `إزالة عامل التصفية: ${filter}`,
    clearAll: 'مسح الكل',
    allSkills: 'كل المهارات',
    matchingSkills: 'المهارات المطابقة',
    skillCount: count => counted(count, 'مهارة واحدة', 'مهارتان', 'مهارات', 'مهارة'),
    sort: label => `الترتيب: ${label}`,
    sorts: { used: 'الأكثر استخدامًا', name: 'الاسم' },
    noMatches: 'لا توجد مهارات تطابق عوامل التصفية هذه.',
    empty: 'لا توجد مهارات بعد',
    emptyHint: 'تظهر هنا المهارات التي يتعلّمها هذا الوكيل والمهارات التي تضيفها.',
    open: name => `فتح ${name}`
  },
  categories: {
    find: 'ابحث عن فئة…',
    noMatches: 'لا توجد فئات مطابقة',
    selected: count => `المحدَّد: ${count}`,
    selectSome: 'اختر فئة واحدة أو أكثر',
    show: count => `عرض ${skills(count)}`,
    clear: 'مسح'
  }
}
