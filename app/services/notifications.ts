import env from '#start/env'

export const notificationsEnabled = Boolean(
  env.get('RELEASE_WEBHOOK_URL') && env.get('RELEASE_WEBHOOK_TOKEN')
)
