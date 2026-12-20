import Container from 'react-bootstrap/Container'

interface FooterProps {
  title?: string
}

function Footer({ title = "DemonLexe's portfolio" }: FooterProps) {
  return (
    <footer className="site-footer text-light py-3 mt-auto">
      <Container className="d-flex flex-wrap justify-content-between align-items-center gap-2">
        <span className="fw-semibold">{title}</span>
        <small className="d-flex flex-wrap gap-3">
          <a href={import.meta.env.BASE_URL} className="link-light text-decoration-underline">
            &larr; All projects
          </a>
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
