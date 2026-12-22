import { circuitBoard } from 'hero-patterns'
import type { CSSProperties, ReactNode } from 'react'
import Container from 'react-bootstrap/Container'
import Nav from 'react-bootstrap/Nav'
import Navbar from 'react-bootstrap/Navbar'
import NavbarBrand from 'react-bootstrap/NavbarBrand'
import NavbarCollapse from 'react-bootstrap/NavbarCollapse'
import NavbarToggle from 'react-bootstrap/NavbarToggle'
import NavLink from 'react-bootstrap/NavLink'

// Subtle circuit-board overlay (hero-patterns) layered over the header gradient.
const HEADER_PATTERN = circuitBoard('#ffffff', 0.12)

export interface SiteHeaderLink<K extends string = string> {
  key: K
  label: string
  href: string
}

interface SiteHeaderProps<K extends string> {
  brand: ReactNode
  brandHref: string
  brandClassName?: string
  onSelectBrand?: () => void
  /** Shown right after the brand, e.g. an availability lozenge. */
  badge?: ReactNode
  /** Right-justified links, collapsed behind a toggle on small screens. */
  links: readonly SiteHeaderLink<K>[]
  activeKey?: K
  onSelectLink?: (key: K) => void
}

/** Sticky gradient header shared by every page on the site. */
function SiteHeader<K extends string>({
  brand,
  brandHref,
  brandClassName = 'fs-3',
  onSelectBrand,
  badge,
  links,
  activeKey,
  onSelectLink,
}: SiteHeaderProps<K>) {
  return (
    <Navbar
      expand="md"
      collapseOnSelect
      sticky="top"
      bg="dark"
      data-bs-theme="dark"
      className="site-header py-3"
      style={{ '--header-pattern': HEADER_PATTERN } as CSSProperties}
    >
      <Container>
        <div className="d-flex align-items-center gap-3">
          <NavbarBrand
            href={brandHref}
            className={`${brandClassName} fw-semibold me-0 text-wrap`}
            onClick={onSelectBrand}
          >
            {brand}
          </NavbarBrand>
          {badge}
        </div>

        {links.length > 0 && (
          <>
            <NavbarToggle aria-controls="main-navbar-nav" />

            <NavbarCollapse id="main-navbar-nav" className="justify-content-end">
              <Nav
                className="ms-auto"
                activeKey={activeKey}
                onSelect={(eventKey) => {
                  const link = links.find((l) => l.key === eventKey)
                  if (link) onSelectLink?.(link.key)
                }}
              >
                {links.map((link) => (
                  <NavLink key={link.key} eventKey={link.key} href={link.href}>
                    {link.label}
                  </NavLink>
                ))}
              </Nav>
            </NavbarCollapse>
          </>
        )}
      </Container>
    </Navbar>
  )
}

export default SiteHeader
