import { test } from '@japa/runner'
import { fetchListing, previewFailure } from '#services/amazon'

test('report an Amazon busy page even when HTTP status is 200', async ({ assert }) => {
  const error = await fetchListing(
    'B0CGG9K8L9',
    async () =>
      new Response('<title>Server Busy</title><form action="/errors/validateCaptcha"></form>')
  ).catch((err) => err)
  assert.equal(previewFailure(error), 'Amazon returned a Server Busy page.')
})

test('preview reports known failures without exposing unexpected exception details', ({
  assert,
}) => {
  assert.equal(previewFailure(Error('Amazon HTTP 503')), 'Amazon HTTP 503.')
  assert.equal(previewFailure(Error('private database details')), 'Unexpected Amazon lookup error.')
})
