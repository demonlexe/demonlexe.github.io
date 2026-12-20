import Badge from 'react-bootstrap/Badge'
import {
  siteConfig,
  type AvailabilityStatus,
  type HeaderTab,
} from '../config.ts'
import SiteHeader, { type SiteHeaderLink } from './SiteHeader.tsx'

interface HeaderProps {
  activeTab?: HeaderTab
  onSelectTab?: (tab: HeaderTab) => void
  availability?: AvailabilityStatus
}

const HEADER_TABS: readonly SiteHeaderLink<HeaderTab>[] = [
  { key: 'home', label: 'Home', href: '#home' },
  { key: 'work', label: 'Work', href: '#work' },
  { key: 'stack', label: 'Stack', href: '#stack' },
  { key: 'pricing', label: 'Pricing', href: '#pricing' },
  { key: 'contact', label: 'Contact', href: '#contact' },
]

const AVAILABILITY_DISPLAY: Record<
  AvailabilityStatus,
  { label: string; bg: string; className: string }
> = {
  open: {
    label: 'For Hire: Open',
    bg: 'success',
    className: 'availability-lozenge',
  },
  busy: {
    label: 'For Hire: Busy',
    bg: '',
    className: 'availability-lozenge availability-lozenge--busy',
  },
  closed: {
    label: 'Closed to comms',
    bg: 'danger',
    className: 'availability-lozenge',
  },
}

/** Roblox portfolio header: name, availability lozenge, and section tabs. */
function Header({
  activeTab = 'home',
  onSelectTab,
  availability = siteConfig.availability,
}: HeaderProps) {
  const status = AVAILABILITY_DISPLAY[availability]

  return (
    <SiteHeader
      brand="DemonLexe"
      brandHref="#home"
      onSelectBrand={() => onSelectTab?.('home')}
      badge={
        <Badge
          pill
          bg={status.bg}
          className={status.className}
          data-testid="availability-lozenge"
        >
          {status.label}
        </Badge>
      }
      links={HEADER_TABS}
      activeKey={activeTab}
      onSelectLink={onSelectTab}
    />
  )
}

export default Header
