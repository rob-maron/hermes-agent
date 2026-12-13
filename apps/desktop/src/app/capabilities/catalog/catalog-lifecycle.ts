import type { CatalogLifecycleFields, CatalogManageAction, CatalogSkillStatus } from '@/types/skill-catalog'

/** A plugin-served row's lifecycle facts with the contract's defaults filled in: a row from a source
 *  without the `lifecycle` feature reads as a live skill nobody here may manage. */
export interface CatalogLifecycle {
  /** What the row's usage counts: distinct teammates, installations, or unsaid. */
  usageUnit: 'members' | 'installs' | null
  /** How many installed it, where the row says so beside its usage. */
  installs: number | null
  status: CatalogSkillStatus
  /** Who made the skill not live. */
  statusBy: 'author' | 'admin' | null
  statusReason: string | null
  statusChangedAt: number | null
  /** The viewer shared this skill. */
  mine: boolean
  /** What the viewer may do to the skill now. */
  manage: CatalogManageAction[]
  publishedAt: number | null
  /** Short display lines (`Hermes 0.21.5+`, `Sandbox only`). */
  requirements: string[]
}

const STATUSES: readonly CatalogSkillStatus[] = ['active', 'unpublished', 'taken_down']
const MANAGE: readonly CatalogManageAction[] = ['unpublish', 'takedown', 'restore', 'publish']
const time = (value: unknown) => (typeof value === 'number' && Number.isFinite(value) ? value : null)
const count = (value: unknown) => (typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : null)

export function catalogLifecycle(row: CatalogLifecycleFields): CatalogLifecycle {
  return {
    usageUnit: row.usage_unit === 'members' || row.usage_unit === 'installs' ? row.usage_unit : null,
    installs: count(row.installs),
    status: STATUSES.find(status => status === row.status) ?? 'active',
    statusBy: row.status_by === 'author' || row.status_by === 'admin' ? row.status_by : null,
    statusReason: typeof row.status_reason === 'string' && row.status_reason ? row.status_reason : null,
    statusChangedAt: time(row.status_changed_at_ms),
    mine: row.mine === true,
    manage: MANAGE.filter(action => row.manage?.includes(action)),
    publishedAt: time(row.published_at_ms),
    requirements: (row.requirements ?? []).filter(line => typeof line === 'string' && line)
  }
}
