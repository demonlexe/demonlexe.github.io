import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { analyticsPlugin } from './build/analytics.ts'
import { htmlInputs, trailingSlashPlugin } from './build/pages.ts'
import { robloxHeadshotPlugin } from './build/robloxHeadshot.ts'
import { robloxGamesPlugin } from './build/robloxGames.ts'
import { seoPlugin } from './build/seo.ts'
import { PAGE_PATHS, siteConfig } from './src/config.ts'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    robloxHeadshotPlugin(siteConfig.robloxUserId),
    robloxGamesPlugin(siteConfig.games.map((game) => game.placeId)),
    seoPlugin(siteConfig),
    trailingSlashPlugin(Object.values(PAGE_PATHS)),
    analyticsPlugin(siteConfig.analytics.gtmContainerId),
  ],
  build: {
    rolldownOptions: {
      input: htmlInputs(import.meta.dirname),
    },
  },
})
