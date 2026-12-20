import { circuitBoard } from 'hero-patterns'
import type { CSSProperties } from 'react'
import { siteConfig } from '../config.ts'
import ToolIcon from './ToolIcon.tsx'

const LANDING_PATTERN = circuitBoard('#ffffff', 0.08)

/** Site root: a single vertical card of link blocks, one per project. */
function LandingPage() {
  const { landing, profile } = siteConfig

  return (
    <div
      className="landing"
      style={{ '--landing-pattern': LANDING_PATTERN } as CSSProperties}
    >
      <main className="landing__card">
        <img
          src={`${import.meta.env.BASE_URL}headshot.png`}
          alt="DemonLexe's Roblox avatar headshot"
          width={96}
          height={96}
          className="landing__avatar headshot rounded-circle"
        />
        <h1 className="landing__name username-vfx">{profile.username}</h1>
        <p className="landing__tagline">{landing.tagline}</p>

        <ul className="landing__links" aria-label="Projects and tools">
          {landing.links.map((link) => (
            <li key={link.path}>
              <a className="landing-link" href={`${import.meta.env.BASE_URL}${link.path}`}>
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
