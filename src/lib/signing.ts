import type { Venue } from '../data/types'
import { generateKeyPair } from './crypto'
import { DEVICE_KEY, loadSecretKey, saveSecretKey } from './venue'
import { kvGet, kvSet } from './storage'

/**
 * Picks the signing key for certificates:
 * the venue's own key if it lives on this device, else a device-local key (generated on first use).
 * Secret keys never leave the device.
 */
export async function getSigningKey(venue: Venue): Promise<string> {
  const own = await loadSecretKey(venue.id)
  if (own) return own
  if (!venue.publicKey) {
    // demo / unkeyed venue: mint a venue-scoped local key once
    const kp = generateKeyPair()
    await saveSecretKey(venue.id, kp.secretKey)
    return kp.secretKey
  }
  const dev = await kvGet<string>(DEVICE_KEY)
  if (dev) return dev
  const kp = generateKeyPair()
  await kvSet(DEVICE_KEY, kp.secretKey)
  return kp.secretKey
}
