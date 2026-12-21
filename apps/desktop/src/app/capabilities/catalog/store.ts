import { Codecs, persistentAtom } from '@/lib/persisted'

// One browsing layout across Skills and Plugins; Installed keeps its own list.
export const $catalogCardView = persistentAtom('hermes.desktop.capabilities.catalogCardView', true, Codecs.bool)

/** Hermes Market's Skills view, in its URL: absent = the agent's own skills, `discover` = the
 *  community catalog, a namespaced contribution id = a plugin tab. */
export const SKILLS_VIEW_PARAM = 'view'
