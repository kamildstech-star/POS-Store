import test from 'node:test'
import assert from 'node:assert/strict'
import { customerDestination, restoreCheckoutAttempt, validOrderReference, readPasswordResetToken } from '../shared/customer-flow.mjs'

const id = '11895b86-2ffd-44a5-82a7-f43909a6f601'
test('customer sign-in only returns to known local customer pages', () => {
  for (const path of ['/cart', '/checkout', '/my-orders', '/my-orders/' + id]) assert.equal(customerDestination(path), path)
  for (const path of [undefined, ['checkout'], '/checkout/../', '/sign-in', '//other.example', 'https://other.example', '/my-orders/invalid', '/my-orders/' + id + '?next=/']) assert.equal(customerDestination(path), '/account')
})
test('checkout recovers only validated opaque identifiers from the old storage key', () => {
  assert.equal(validOrderReference(id), true)
  assert.equal(validOrderReference(id + '/'), false)
  assert.deepEqual(restoreCheckoutAttempt(JSON.stringify({ attempt_id: id, quote_token: 'opaque', address: 'do not preserve' })), { attempt_id: id, quote_token: 'opaque' })
  assert.equal(restoreCheckoutAttempt('broken'), undefined)
  assert.equal(restoreCheckoutAttempt(JSON.stringify({ attempt_id: id, quote_token: '' })), undefined)
})

test('password reset reads one lowercase opaque token from the URL fragment only', () => {
  const token = 'abc0'.repeat(16)
  assert.equal(readPasswordResetToken('#token=' + token), token)
  for (const value of [undefined, '?token=' + token, '#token=short', '#token=' + token.toUpperCase(), '#token=' + token + '&token=' + token]) assert.equal(readPasswordResetToken(value), '')
})
