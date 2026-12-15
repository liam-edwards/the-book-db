import { defineConfig, loadEnv } from 'vite'
import { getDirname } from '@adonisjs/core/helpers'
import inertia from '@adonisjs/inertia/client'
import vue from '@vitejs/plugin-vue'
import adonisjs from '@adonisjs/vite/client'
import tailwindcss from '@tailwindcss/vite'

// Keep the reverse proxy hostname out of both source control and client env.
const { DEV_ALLOWED_HOST } = loadEnv(
  process.env.NODE_ENV || 'development',
  process.cwd(),
  'DEV_ALLOWED_HOST'
)

export default defineConfig({
  plugins: [
    inertia({ ssr: { enabled: false } }),
    vue(),
    adonisjs({ entrypoints: ['inertia/app/app.ts'], reload: ['resources/views/**/*.edge'] }),
    tailwindcss(),
  ],

  server: {
    allowedHosts: ['localhost', '127.0.0.1', ...(DEV_ALLOWED_HOST ? [DEV_ALLOWED_HOST] : [])],
  },

  /**
   * Define aliases for importing modules from
   * your frontend code
   */
  resolve: {
    alias: {
      '~/': `${getDirname(import.meta.url)}/inertia/`,
    },
  },
})
