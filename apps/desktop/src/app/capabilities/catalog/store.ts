import { Codecs, persistentAtom } from '@/lib/persisted'

// One browsing layout across Skills and Plugins; Installed keeps its own list.
export const $catalogCardView = persistentAtom('hermes.desktop.capabilities.catalogCardView', true, Codecs.bool)

/** The Capabilities page's Skills view, in its URL: absent = the agent's own skills, `discover` = the
 *  catalog. A link into the catalog (the agent Skills banner) names `discover`. */
export const SKILLS_VIEW_PARAM = 'view'
