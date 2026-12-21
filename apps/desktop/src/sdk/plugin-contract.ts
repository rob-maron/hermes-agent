// The plugin authoring contract types; the SDK barrel re-exports them.
import type { ComponentType } from 'react'

import type { ResolvedOwner } from '@/api/client'
import type { PixelIconName } from '@/lib/pixel-icon-registry'

/** Optional data of a MARKET_SKILLS_TABS_AREA contribution. A title and render suffice.
 * The app owns presentation, ordering and local filtering. Each source owns its permissions. */
export interface MarketSkillsTabData {
  label?: string
  sharedBy?: string
  discover?: ComponentType<{
    profile: ResolvedOwner
    /** The shelf needs only a few rows. Omitted when Desktop needs the complete list. */
    limit?: number
    publish: (items: MarketSkillPreview[]) => void
  }>
}

/** Rows are scoped to one tab. Open and the optional action return to the plugin.
 * Neither search terms nor install authority cross this boundary. */
export interface MarketSkillPreview {
  id: string
  name: string
  open: () => void
  description?: string
  author?: string
  category?: string
  icon?: PixelIconName
  badge?: string
  installed?: boolean
  usageLabel?: string
  action?: {
    kind: 'install' | 'update'
    label: string
    run: (done: (result: 'success' | 'failure' | 'cancel') => void) => void
  }
}

export type { ClearProfileBackendInput, SetProfileBackendInput } from './profile-backend'

export type {
  HermesPlugin,
  PetMessageTone,
  PetSayOptions,
  PluginAppActionId,
  PluginAppActionInfo,
  PluginContext,
  PluginContribution,
  PluginFileEntry,
  PluginFiles,
  PluginFilesResult,
  PluginFolder,
  PluginNativeNotificationInput,
  PluginNotificationAction,
  PluginOs,
  PluginPet,
  PluginPreview,
  PluginRequest,
  PluginRequestDeclined,
  PluginRequestHandler,
  PluginRestOptions,
  PluginRunActionResult,
  PluginSettingsPage,
  PluginSettingsSubpage,
  PluginStorage
} from '@/contrib/plugin'

export type { PluginWorkspaceOptions } from '@/contrib/types'
