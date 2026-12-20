import { circuitBoard } from 'hero-patterns'
import type { CSSProperties } from 'react'
import { siteConfig } from '../config.ts'
import LinkedInLogo from './LinkedInLogo.tsx'
import ToolIcon from './ToolIcon.tsx'

const LANDING_PATTERN = circuitBoard('#ffffff', 0.08)

/** Site root: a single vertical card of link blocks, one per project. */
function LandingPage() {
  const { landing } = siteConfig

  return (
    <div
      className="landing"
      style={{ '--landing-pattern': LANDING_PATTERN } as CSSProperties}
    >
      <main className="landing__card">
        <img
          src={`${import.meta.env.BASE_URL}${landing.headshot}`}
          alt={landing.name}
          width={96}
          height={96}
          className="landing__avatar headshot rounded-circle"
        />
        <div className="landing__name-row">
          <h1 className="landing__name username-vfx">{landing.name}</h1>
          <a
            href={landing.linkedinUrl}
            target="_blank"
            rel="noreferrer"
            aria-label={`${landing.name} on LinkedIn`}
            className="landing__linkedin"
            data-analytics-event="select_content"
            data-analytics-content-type="social"
            data-analytics-content-id="linkedin"
          >
            <LinkedInLogo />
          </a>
        </div>
        <p className="landing__tagline">{landing.tagline}</p>

        <ul className="landing__links" aria-label="Projects and tools">
          {landing.links.map((link) => (
            <li key={link.path}>
              <a
                className="landing-link"
                href={`${import.meta.env.BASE_URL}${link.path}`}
                data-analytics-event="select_content"
                data-analytics-content-type="tool"
                data-analytics-content-id={link.path.replace(/\/$/, '')}
              >
                <span className={`landing-link__icon landing-link__icon--${link.icon}`}>
                  <ToolIcon name={link.icon} />
                </span>
                <span className="landing-link__text">
                  <span className="landing-link__title">{link.title}</span>
                  <span className="landing-link__description">{link.description}</span>
                </span>
              </a>
            </li>
          ))}
        </ul>

        <footer className="landing__footer">
          All rights reserved &mdash;{' '}
          <a
            href="https://github.com/demonlexe/demonlexe.github.io/blob/main/LICENSE"
            target="_blank"
            rel="noreferrer"
          >
            License
          </a>
        </footer>
      </main>
    </div>
  )
}

export default LandingPage
