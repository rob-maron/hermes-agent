/** `share` offers one of the profile's own skills to a source; entries only ever offer the other three. */
export type CatalogAction = 'install' | 'update' | 'uninstall' | 'share'
export type ManagedState = 'not_installed' | 'installed' | 'removed' | 'unmanaged_local' | 'pending' | 'unavailable'

/** What a viewer may do to a shared skill's lifecycle (a source with the `lifecycle` feature). */
export type CatalogManageAction = 'unpublish' | 'takedown' | 'restore' | 'publish'
/** Whether a shared skill is live. Unpublished and taken-down skills are hidden and not installable. */
export type CatalogSkillStatus = 'active' | 'unpublished' | 'taken_down'

/** The lifecycle fields a source may add to a row; every one is optional on the wire. */
export interface CatalogLifecycleFields {
  /** What `usage` counts: distinct teammates, or installations. */
  usage_unit?: 'members' | 'installs' | null
  /** How many installed it, whatever `usage` counts. */
  installs?: number | null
  status?: CatalogSkillStatus
  /** Who made the skill not live. */
  status_by?: 'author' | 'admin' | null
  status_reason?: string | null
  status_changed_at_ms?: number | null
  /** The viewer shared this skill. */
  mine?: boolean
  manage?: CatalogManageAction[]
  published_at_ms?: number | null
  /** Short display lines (`Hermes 0.21.5+`, `Sandbox only`). */
  requirements?: string[]
}

export interface CatalogProvider {
  id: string
  plugin_id: string
  label: string
  version: string | null
  author: string | null
  managed_state: ManagedState
  scan_verdict: 'safe' | 'caution' | 'dangerous' | 'unknown'
  actions: CatalogAction[]
}

export interface CatalogSource {
  id: string
  label: string
  searchable: boolean
  provider: { id: string; plugin_id: string }
  state: 'ready' | 'hidden' | 'sign_in_required' | 'unavailable'
  message: string
  /** The source accepts the profile's own skills (the share action). Absent on older backends. */
  shares?: boolean
  /** What the source implements beyond the base contract; `lifecycle` is manage + the status fields. */
  features?: string[]
  /** The organization's display name. */
  organization?: string | null
  /** The viewer's role there: an admin may take down and restore any skill and sees not-live ones. */
  role?: 'member' | 'admin'
}

export interface CatalogFile {
  path: string
  size: number
  change: 'add' | 'replace' | 'remove' | 'unchanged'
}

export interface CatalogFinding {
  id: string
  severity: 'info' | 'low' | 'medium' | 'high' | 'critical'
  category: string
  file: string | null
  line: number | null
  description: string
  acknowledgement_required: boolean
}

export interface CatalogReview {
  review_id: string | null
  action: CatalogAction
  identifier: string
  version: string | null
  installation_revision: string | null
  target_relative_path: string
  summary: string
  files: CatalogFile[]
  preview_complete: boolean
  scan: {
    verdict: CatalogProvider['scan_verdict']
    policy: 'allow' | 'acknowledge' | 'block' | 'unavailable'
    summary: string
    findings: CatalogFinding[]
    complete: boolean
  }
  acknowledgements_required: string[]
  policy_revision: string | null
  content_digest: string | null
  setup_guidance: { id: string; summary: string; detail: string }[]
  confirmable: boolean
  review_token: string | null
  expires_at_ms: number | null
}

export interface CatalogOperation {
  operation_id: string
  identifier: string
  action: CatalogAction
  state: 'pending' | 'completed' | 'failed' | 'unknown'
  outcome: 'installed' | 'updated' | 'uninstalled' | 'shared' | 'unchanged' | 'refused' | null
  managed_state: ManagedState
  message: string
  installation_revision: string | null
}

export interface CatalogManagedInstallation {
  identifier: string
  target_relative_path: string
  installed_version: string | null
  latest_version: string | null
  managed_state: ManagedState
  installation_revision: string | null
  actions: CatalogAction[]
}

export interface CatalogSecurityCheck {
  id: string
  label: string
  status: 'passed' | 'failed' | 'unknown'
  detail: string | null
}

export interface CatalogVersionRow {
  version: string
  published_at_ms: number | null
  summary: string | null
  author: string | null
}

export interface CatalogActivityRow {
  kind: 'published' | 'unpublished' | 'taken_down' | 'restored'
  at_ms: number | null
  actor: string | null
  actor_role: 'author' | 'admin' | null
  reason: string | null
}

/** A row as a source's search, detail and manage answers carry it. */
export type CatalogSourceRow = CatalogLifecycleFields & {
  identifier: string
  name?: string
  description?: string
  provider: CatalogProvider
  category?: string | null
  usage?: number | null
  recommended_version?: string | null
}

export interface CatalogPreview {
  entry: CatalogSourceRow
  skill_md: string
  files: CatalogFile[]
  preview_complete: boolean
  /** The lifecycle additions, each absent on an older backend. */
  content_hash?: string | null
  security_checks?: CatalogSecurityCheck[]
  /** Newest first. */
  versions?: CatalogVersionRow[]
  /** Newest first; only what this viewer may see. */
  activity?: CatalogActivityRow[]
}
