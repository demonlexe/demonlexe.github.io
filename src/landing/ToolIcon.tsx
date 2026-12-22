import type { ReactNode } from 'react'
import type { ToolIcon as ToolIconName } from '../config.ts'

const PATHS: Record<ToolIconName, ReactNode> = {
  // Roblox mark: a tilted square with a square cutout.
  roblox: (
    <path
      fillRule="evenodd"
      transform="rotate(15 12 12)"
      d="M3.5 3.5h17v17h-17zM10 10v4h4v-4z"
    />
  ),
  // Recipe card with a checklist.
  recipes: (
    <path
      fillRule="evenodd"
      d="M6 2h12a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zm0 2v16h12V4zm1.5 3.2 1-1 1.2 1.2 2.3-2.3 1 1-3.3 3.3zM14 6.5h3v1.5h-3zm-6.5 5h9V13h-9zm0 4h9V17h-9z"
    />
  ),
  // Speech bubble with opening quote marks.
  quote: (
    <path
      fillRule="evenodd"
      d="M4 3h16a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2h-8l-5 4v-4H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zm3 5v5h3.5V9.5H9c0-1 .5-1.5 1.5-1.5V6.5C8.3 6.5 7 7.5 7 8zm6.5 0v5H17V9.5h-1.5c0-1 .5-1.5 1.5-1.5V6.5c-2.2 0-3.5 1-3.5 1.5z"
    />
  ),
}

interface ToolIconProps {
  name: ToolIconName
}

function ToolIcon({ name }: ToolIconProps) {
  return (
    <svg
      data-testid={`tool-icon-${name}`}
      aria-hidden="true"
      focusable="false"
      width="1em"
      height="1em"
      viewBox="0 0 24 24"
      fill="currentColor"
    >
      {PATHS[name]}
    </svg>
  )
}

export default ToolIcon
