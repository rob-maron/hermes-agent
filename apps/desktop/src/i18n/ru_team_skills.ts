import type { TeamSkillsTranslations } from './types_team_skills'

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

// Hermes Market, the Team Skills directory and the skill sheet, wired into ru_catalog.ts as `team`.
export const ruTeamSkills: TeamSkillsTranslations = {
  market: {
    subtitle: 'Плагины и навыки из каталога и вашей организации.',
    scopes: { all: 'Все', plugins: 'Плагины', skills: 'Навыки' },
    scopesLabel: 'Показывать',
    search: 'Поиск плагинов и навыков',
    openSearch: 'Поиск',
    closeSearch: 'Закрыть поиск',
    about: section => `О разделе «${section}»`,
    plugins: 'Плагины',
    pluginsInfo:
      'Расширяйте Hermes поставщиками моделей, инструментами рабочего стола и изолированными средами выполнения.',
    viewAllPlugins: 'Все плагины',
    officialBy: { before: 'Разработка и поддержка:', after: '.' },
    skills: 'Навыки',
    skillsInfo: 'Готовые сценарии и рабочие процессы от вашей организации и сообщества.',
    teamInfo: 'Проверенные навыки, которыми поделились коллеги из вашей организации.',
    viewAllTeam: (organization, count) =>
      `${organization ? `Все навыки ${organization}` : 'Все навыки команды'}${count === null ? '' : ` (${count})`}`,
    mostInstalled: organization => (organization ? `№ 1 по установкам в ${organization}` : '№ 1 по установкам'),
    mostUsed: organization => (organization ? `№ 1 по использованию в ${organization}` : '№ 1 по использованию'),
    community: 'Навыки сообщества',
    communityInfo: 'Популярные открытые навыки, опубликованные сообществом Hermes.',
    viewAllCommunity: 'Все навыки сообщества',
    noMatches: query => `Нет плагинов и навыков по запросу «${query}».`
  },
  usage: {
    members: count => plural(count, 'коллега', 'коллеги', 'коллег'),
    installs: count => plural(count, 'установка', 'установки', 'установок'),
    membersAtLeast: count => `${count}+ коллег`,
    installsAtLeast: count => `${count}+ установок`
  },
  directory: {
    title: 'Навыки команды',
    skillsCrumb: 'Навыки',
    views: { yours: 'Ваши навыки', team: 'Навыки команды', community: 'Сообщество' },
    viewsLabel: 'Источник навыков',
    subtitle: organization =>
      organization
        ? `Готовые навыки, которыми поделились коллеги из ${organization}.`
        : 'Готовые навыки, которыми поделились ваши коллеги.',
    share: 'Поделиться навыком',
    shareChoose: 'Выберите навык, которым хотите поделиться',
    shareEmpty: 'У этого агента пока нет собственных навыков, которыми можно поделиться.',
    search: 'Поиск навыков, тем или коллег',
    installFilterLabel: 'Фильтр по установке',
    filters: {
      all: 'Все',
      installed: 'Установленные',
      notInstalled: 'Не установленные',
      update: 'Есть обновление',
      local: 'Локальная копия',
      retired: 'Снятые'
    },
    allStatuses: 'Все статусы',
    allCategories: 'Все категории',
    statusChip: status => `Статус: ${status}`,
    removeFilter: filter => `Убрать фильтр: ${filter}`,
    clearAll: 'Сбросить все',
    attention: 'Требует вашего внимания',
    updates: count => plural(count, 'доступное обновление', 'доступных обновления', 'доступных обновлений'),
    popular: organization => (organization ? `Популярное в ${organization}` : 'Популярное в вашей команде'),
    popularNote: (limit, threshold) => `Топ-${limit} по установкам (${threshold})`,
    popularUsedNote: (limit, threshold) => `Топ-${limit} по использованию (${threshold})`,
    previous: 'Назад',
    next: 'Вперёд',
    allSkills: 'Все навыки',
    matchingSkills: 'Подходящие навыки',
    skillCount: count => plural(count, 'навык', 'навыка', 'навыков'),
    sort: label => `Сортировка: ${label}`,
    sorts: { used: 'По использованию', installed: 'По числу установок', newest: 'Сначала новые' },
    noMatches: 'Под эти фильтры не подходит ни один навык.',
    empty: 'Навыков команды пока нет',
    emptyHint: 'Здесь появятся навыки, которыми поделятся ваши коллеги.',
    loadFailed: 'Не удалось загрузить навыки команды.',
    yoursSubtitle: 'Навыки этого агента. Здесь можно включить или выключить каждый.',
    browse: 'Обзор по категориям',
    categoryCount: count => plural(count, 'категория', 'категории', 'категорий'),
    uncategorized: 'Без категории',
    elsewhere: count => `Показать ${plural(count, 'совпадение', 'совпадения', 'совпадений')} в других категориях`
  },
  categories: {
    title: 'Категории',
    find: 'Найти категорию…',
    noMatches: 'Подходящих категорий нет',
    selected: count => `Выбрано: ${count}`,
    selectSome: 'Выберите одну или несколько',
    show: count => `Показать ${plural(count, 'навык', 'навыка', 'навыков')}`,
    clear: 'Сбросить',
    more: (first, more) => `${first} +${more}`,
    groups: {
      company: 'Вся компания',
      build: 'Разработка и выпуск',
      market: 'Выход на рынок',
      operations: 'Операции и управление',
      other: 'Другое'
    },
    areas: {
      allOrg: 'Вся организация',
      engineering: 'Разработка',
      product: 'Продукт',
      design: 'Дизайн',
      marketing: 'Маркетинг',
      sales: 'Продажи и GTM',
      support: 'Поддержка клиентов',
      finance: 'Финансы и операции',
      people: 'Персонал и HR',
      legal: 'Право и безопасность'
    }
  },
  card: {
    open: name => `Открыть «${name}»`,
    rank: rank => `#${rank}`,
    you: 'Вы',
    update: version => `Обновить до v${version}`,
    reinstall: 'Переустановить',
    status: {
      published: 'Опубликован',
      unpublished: 'Снят с публикации',
      takenDown: 'Заблокирован',
      localCopy: 'Локальная копия',
      removed: 'Удалён',
      pending: 'Ожидание',
      unavailable: 'Недоступен'
    },
    installedVersion: version => `Установлен · v${version}`,
    version: version => `v${version}`
  },
  sheet: {
    sharedBy: 'Автор:',
    hidden: 'Этот навык скрыт, новые установки заблокированы.',
    hiddenBy: {
      you: 'Вы сняли его с публикации.',
      author: 'Автор снял его с публикации.',
      admin: 'Администратор снял его с публикации.',
      takenDown: 'Администратор заблокировал его.'
    },
    reason: reason => `Причина: «${reason}»`,
    quote: text => `«${text}»`,
    about: 'О навыке',
    showMore: 'Показать больше',
    showLess: 'Показать меньше',
    meta: { version: 'Версия', published: 'Опубликован', requirements: 'Требования', team: 'Команда' },
    latest: version => `v${version} (последняя)`,
    securityChecks: 'Проверки безопасности',
    passed: count => `Пройдено: ${count}`,
    passedOf: (passed, total) => `Пройдено: ${passed} из ${total}`,
    checkStatus: { passed: 'Пройдена', failed: 'Не пройдена', unknown: 'Не проверялась' },
    versionHistory: 'История версий',
    versionCount: count => plural(count, 'версия', 'версии', 'версий'),
    viewing: 'Показана',
    advanced: 'Дополнительно',
    advancedNote: 'Технические сведения и исходник',
    contentHash: 'Хеш содержимого',
    copyHash: 'Скопировать хеш содержимого',
    activity: 'Действия',
    activityCount: count => plural(count, 'действие', 'действия', 'действий'),
    activityKinds: {
      published: 'Опубликован',
      unpublished: 'Снят с публикации',
      taken_down: 'Заблокирован',
      restored: 'Восстановлен'
    },
    by: name => `${name}`,
    byYou: 'вы',
    byRole: { author: 'автор', admin: 'администратор' },
    install: 'Установить навык',
    installFor: count => `Установить для ${plural(count, 'агента', 'агентов', 'агентов')}`,
    installForAll: 'Установить для всех агентов',
    updateTo: version => `Обновить до v${version}`,
    reinstall: 'Переустановить навык',
    saveAccess: 'Сохранить доступ агентов',
    uninstall: 'Удалить',
    uninstallAll: 'Удалить у всех агентов',
    blocked: status => `Установка заблокирована. Статус навыка: ${status}`,
    unavailableTitle: 'Навык недоступен',
    unavailableBody:
      'Этот навык больше недоступен в каталоге вашей организации. Участники не видят заблокированные навыки и причины блокировки.',
    close: 'Закрыть',
    loadFailed: 'Не удалось загрузить сведения об этом навыке.'
  },
  agents: {
    title: 'Агенты',
    canUse: skill => `Агенты, которым доступен «${skill}»`,
    none: 'Агенты пока не выбраны',
    choose: 'Выбрать агентов',
    scopedTo: names => `Только для: ${names}`,
    count: count => plural(count, 'агент', 'агента', 'агентов'),
    all: 'Все агенты',
    applyAll: 'Применить ко всем агентам',
    applyAllHint: 'Все агенты, которые есть у вас сейчас',
    selectToInstall: 'Перед установкой выберите хотя бы одного агента.',
    selectToSave: 'Перед сохранением выберите хотя бы одного агента.',
    unavailable: 'Навыки команды недоступны для этого агента.',
    checking: 'Проверка…',
    local: 'У агента есть собственная копия навыка с таким названием.',
    needsReview: 'Перед установкой нужна проверка.',
    failed: (agent, reason) => `${agent}: ${reason}`,
    partial: 'Некоторых агентов изменить не удалось',
    saved: 'Доступ агентов сохранён'
  },
  manage: {
    menu: 'Управление навыком',
    back: 'Назад к навыку',
    roles: { author: 'Действие автора', admin: 'Действие администратора' },
    by: 'автор:',
    willBe: 'Этот навык будет:',
    recorded: 'Попадёт в журнал действий',
    cancel: 'Отмена',
    steps: {
      unpublish: {
        title: 'Снять навык с публикации',
        body: '',
        effects: ['Убран из основного каталога.', 'Закрыт для новых установок.'],
        note: 'Существующие установки и история версий сохранятся. Вернуть навык в каталог можно в любой момент.',
        reasonLabel: 'Причина снятия с публикации',
        reasonPlaceholder: 'Например: обновляем шаблон под критерии четвёртого квартала…',
        reasonRequired: 'Чтобы снять навык с публикации, укажите причину',
        confirm: 'Снять с публикации',
        done: 'Навык снят с публикации'
      },
      takedown: {
        title: 'Заблокировать навык',
        body: '',
        effects: ['Убран из основного каталога.', 'Закрыт для новых установок.'],
        note: 'История версий сохранится для аудита. Навык можно будет восстановить, когда проблема будет устранена.',
        reasonLabel: 'Причина блокировки',
        reasonPlaceholder: 'Например: раскрывает учётные данные или личные данные…',
        reasonRequired: 'Чтобы заблокировать навык, укажите причину',
        confirm: 'Заблокировать',
        done: 'Навык заблокирован'
      },
      restore: {
        title: 'Восстановить навык',
        body: '',
        effects: ['Возвращён в основной каталог.', 'Открыт для новых установок.'],
        note: '',
        reasonLabel: 'Причина восстановления',
        reasonPlaceholder: 'Например: разработчик убрал зашитые в код учётные данные',
        reasonRequired: 'Чтобы восстановить навык, укажите причину',
        confirm: 'Восстановить',
        done: 'Навык восстановлен'
      },
      publish: {
        title: 'Опубликовать навык',
        body: 'Навык вернётся в основной каталог, и его смогут установить все пользователи.',
        effects: [],
        note: 'В журнале действий появится запись о повторной публикации.',
        reasonLabel: '',
        reasonPlaceholder: '',
        reasonRequired: '',
        confirm: 'Опубликовать',
        done: 'Навык опубликован'
      }
    },
    reasonTooLong: 'Причина слишком длинная. Сократите её и попробуйте снова.',
    changed: 'Пока вы смотрели, навык изменился. Показано его актуальное состояние.',
    denied: 'У вас нет прав на это действие с навыком.',
    gone: 'Этот навык больше недоступен.',
    signIn: 'Срок действия входа истёк. Войдите снова и повторите попытку.',
    unavailable: 'Навыки команды сейчас недоступны. Повторите попытку чуть позже.',
    failed: 'Не получилось. Попробуйте снова.'
  }
}
