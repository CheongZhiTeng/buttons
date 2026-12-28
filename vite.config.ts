import { defineConfig, loadEnv } from 'vite'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd())
  if (env.VITE_PROVIDER_MODE && env.VITE_PROVIDER_MODE !== 'disabled') {
    throw new Error(
      'Provider access requires an approved implementation. See docs/provider-compliance.md',
    )
  }
  return { base: '/', build: { assetsInlineLimit: 0 } }
})
