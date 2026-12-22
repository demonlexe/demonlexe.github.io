import Container from 'react-bootstrap/Container'

const ISSUES_URL = 'https://github.com/demonlexe/demonlexe.github.io/issues'

interface FooterProps {
  title?: string
  /** Links to the repo's GitHub issues; shown on the tools, not the portfolio. */
  showReportIssue?: boolean
}

function Footer({ title = "DemonLexe's portfolio", showReportIssue = false }: FooterProps) {
  return (
    <footer className="site-footer text-light py-3 mt-auto">
      <Container className="d-flex flex-wrap justify-content-between align-items-center gap-2">
        <span className="fw-semibold">{title}</span>
        <small className="d-flex flex-wrap gap-3">
          <a href={import.meta.env.BASE_URL} className="link-light text-decoration-underline">
            &larr; All projects
          </a>
          {showReportIssue && (
            <a
              href={ISSUES_URL}
              target="_blank"
              rel="noreferrer"
              className="link-light text-decoration-underline"
            >
              Report an issue
            </a>
          )}
          <span>
            All rights reserved &mdash; not for reuse without permission.{' '}
            <a
              href="https://github.com/demonlexe/demonlexe.github.io/blob/main/LICENSE"
              target="_blank"
              rel="noreferrer"
              className="link-light text-decoration-underline"
            >
              License
            </a>
          </span>
        </small>
      </Container>
    </footer>
  )
}

export default Footer
