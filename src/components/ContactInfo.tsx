import { siteConfig, type ContactDetails } from '../config.ts'

interface ContactInfoProps {
  contact?: ContactDetails
}

function ContactInfo({ contact = siteConfig.contact }: ContactInfoProps) {
  const discordUrl = `https://discord.com/users/${encodeURIComponent(contact.discordUserId)}`
  const robloxUrl = `https://www.roblox.com/users/profile?username=${encodeURIComponent(contact.robloxUsername)}`
  const githubUrl = `https://github.com/${encodeURIComponent(contact.githubUsername)}`

  return (
    <div className="mt-4">
      <ul aria-label="Contact links" className="list-unstyled mb-0 d-flex flex-column gap-3 fs-4">
        <li>
          <a
            href={discordUrl}
            target="_blank"
            rel="noreferrer"
            data-analytics-event="generate_lead"
            data-analytics-method="discord"
          >
            Discord (demonlexe)
          </a>
          <span
            role="img"
            aria-label="Recommended contact method"
            title="Recommended contact method"
            className="ms-2 text-warning"
          >
            ★
          </span>
        </li>
        <li>
          <a
            href={robloxUrl}
            target="_blank"
            rel="noreferrer"
            data-analytics-event="generate_lead"
            data-analytics-method="roblox"
          >
            Roblox Profile
          </a>
        </li>
        <li>
          <a
            href={githubUrl}
            target="_blank"
            rel="noreferrer"
            data-analytics-event="generate_lead"
            data-analytics-method="github"
          >
            GitHub
          </a>
        </li>
      </ul>
    </div>
  )
}

export default ContactInfo
