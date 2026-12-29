import type { MarketTranslations } from './en_market'

/** Russian has three forms: 1 навык, 2 навыка, 5 навыков. */
function form(count: number, one: string, few: string, many: string) {
  const tens = count % 100
  const units = count % 10

  if (units === 1 && tens !== 11) {
    return one
  }

  return units >= 2 && units <= 4 && (tens < 12 || tens > 14) ? few : many
}

const plural = (count: number, one: string, few: string, many: string) => `${count} ${form(count, one, few, many)}`

export const ruMarket: MarketTranslations = {
  subtitle: 'Найдите навыки, которые научат агента новым задачам, и плагины, которые добавят инструменты в Hermes.',
  home: {
    prompt: 'Чем вам может помочь навык или плагин?',
    more: 'Ещё',
    moreFilters: 'Другие фильтры',
    sharedBy: 'Кто поделился',
    backToFilters: 'Назад к фильтрам',
    installation: 'Установка',
    any: 'Любая',
    tier: 'Уровень плагина',
    source: 'Источник навыка',
    localSearch: 'Локальный поиск по каталогу',
    conversation: 'Поиск в маркете',
    sidebar: 'Открыть на боковой панели',
    followUp: 'Задайте ещё вопрос…',
    resources: 'Ресурсы в этом поиске',
    notice: 'Поиск отправит ваш вопрос и общедоступные результаты выбранной модели.',
    thinking: 'Поиск в каталоге…',
    blocked: 'Ваша организация запретила эту модель. Локальный поиск доступен.',
    failed: 'Умный поиск недоступен. Локальный поиск по-прежнему работает.',
    assetTool: (medium, name) => `Для создания материалов ${medium} попробуйте ${name}.`,
    resultsFor: title => `Результаты по запросу «${title}»`,
    viewSkill: 'Открыть навык',
    viewPlugin: 'Открыть плагин',
    tool: 'Инструмент',
    server: 'MCP-сервер',
    connector: 'Подключение',
    viewTool: 'Открыть инструменты',
    viewMcp: 'Открыть MCP',
    viewConnector: 'Открыть подключение',
    quality: 'Для удобства работы',
    qualityInfo: 'Новые инструменты, сочетания клавиш и настройки Hermes.',
    community: 'Плагины сообщества и проверенные плагины',
    communityInfo: 'Плагины от сообщества и проверенных разработчиков.',
    submit: 'Хотите предложить плагин или навык?',
    seeSkills: 'Все навыки'
  },
  scopes: { all: 'Все', plugins: 'Плагины', skills: 'Навыки' },
  scopesLabel: 'Показывать',
  openSearch: 'Поиск',
  types: { skill: 'Навык', plugin: 'Плагин' },
  by: name => `от ${name}`,
  examples: {
    email: 'Найти письма, на которые нужно ответить',
    test: 'Выяснить, почему не проходит тест',
    sources: 'Найти источники, подтверждающие утверждение',
    notes: 'Навести порядок в заметках Obsidian',
    chat: 'Найти что-то из прошлого чата',
    model: 'Создать 3D-модель в Blender'
  },
  skillsInfo: 'Повторяемые задачи, которыми с вами поделились или которые опубликовало сообщество Hermes.',
  community: 'Навыки сообщества',
  communityInfo: 'Популярные открытые навыки, опубликованные сообществом Hermes.',
  noMatches: query => `Нет плагинов и навыков по запросу «${query}».`,
  directory: {
    views: { yours: 'Ваши навыки', community: 'Сообщество' },
    viewsLabel: 'Источник навыков',
    yoursSubtitle: 'Навыки этого агента. Здесь можно включить или выключить каждый.'
  },
  yours: {
    originLabel: 'Фильтр по источнику навыка',
    own: 'Ваши',
    all: 'Все',
    removeFilter: filter => `Убрать фильтр: ${filter}`,
    clearAll: 'Сбросить все',
    allSkills: 'Все навыки',
    matchingSkills: 'Подходящие навыки',
    skillCount: count => plural(count, 'навык', 'навыка', 'навыков'),
    sort: label => `Сортировка: ${label}`,
    sorts: { used: 'По использованию', name: 'По названию' },
    noMatches: 'Под эти фильтры не подходит ни один навык.',
    empty: 'Навыков пока нет',
    emptyHint: 'Здесь появятся навыки, которые освоит этот агент, и те, что добавите вы.',
    open: name => `Открыть «${name}»`
  },
  categories: {
    find: 'Найти категорию…',
    noMatches: 'Подходящих категорий нет',
    selected: count => `Выбрано: ${count}`,
    selectSome: 'Выберите одну или несколько',
    show: count => `Показать ${plural(count, 'навык', 'навыка', 'навыков')}`,
    clear: 'Сбросить'
  }
}
