import { Button } from '@/components/ui/button'
import { Tip } from '@/components/ui/tooltip'
import { useI18n } from '@/i18n'
import { Check, Loader2, Plus } from '@/lib/icons'

interface CatalogAddButtonProps {
  name: string
  installed: boolean
  installing: boolean
  disabled: boolean
  onInstall: () => void
  /** Hero cards and the detail have room: "+ Install" instead of a bare +. */
  labeled?: boolean
  /** The detail's main action: full size and filled, not the card's quiet outline. */
  prominent?: boolean
  /** The bare +'s accessible name and tooltip, where the source's own word is "Install". */
  label?: string
  /** The agent it installs onto, named when the page could pick another: "Install to {agent}". */
  target?: string
}

type CatalogCopy = ReturnType<typeof useI18n>['t']['catalog']

/** The labeled button's face: where it installs to when the page could pick another agent. */
function faceText(c: CatalogCopy, installing: boolean, installed: boolean, target?: string) {
  if (installing || installed) {
    return installing ? c.installing : c.installed
  }

  return target ? `${c.installTo} ${target}` : c.install
}

/** Install is one-way, so it is a button, not a switch: + installs, then the
 *  owner's on/off switch and ⋯ menu take the slot. The check only shows as a
 *  fallback for installed entries whose owner renders no switch. */
export function CatalogAddButton({ name, installed, installing, disabled, onInstall, labeled, prominent, label: named, target }: CatalogAddButtonProps) {
  const { t } = useI18n()

  // The labeled form says "Install" on its face, so its accessible name and
  // tooltip-free look match; the bare + keeps the "Add <name>" tooltip.
  const label = labeled
    ? `${installed ? t.catalog.installed : t.catalog.install} ${name}`
    : (named ?? `${installed ? t.catalog.added : t.catalog.add} ${name}`)

  const button = (
    <Button
      aria-busy={installing}
      aria-label={label}
      disabled={disabled || installing || installed}
      onClick={onInstall}
      size={prominent ? 'sm' : labeled ? 'xs' : 'icon-xs'}
      variant={prominent && !installed ? 'default' : labeled ? 'outline' : 'ghost'}
    >
      {installing ? <Loader2 className="animate-spin text-(--ui-text-tertiary)" /> : installed ? <Check /> : <Plus />}
      {labeled && faceText(t.catalog, installing, installed, target)}
    </Button>
  )

  return labeled ? button : <Tip label={installed || !target ? label : faceText(t.catalog, false, false, target)}>{button}</Tip>
}
