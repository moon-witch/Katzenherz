import { Reader } from 'mmdb-lib'
import { createRequire } from 'node:module'
import { readFileSync } from 'node:fs'
import { isIP } from 'node:net'
const countries = new Reader(
  readFileSync(
    createRequire(import.meta.url).resolve(
      '@ip-location-db/geo-whois-asn-country-mmdb/geo-whois-asn-country.mmdb',
    ),
  ),
)
export function visitorCurrency(preference: string | undefined, address: string) {
  if (preference === 'CHF' || preference === 'EUR') return preference
  const ip = address.replace(/^::ffff:(?=[0-9.]+$)/i, '')
  if (isIP(ip)) {
    const record: unknown = countries.get(ip)
    if (
      record &&
      typeof record === 'object' &&
      'country_code' in record &&
      record.country_code === 'CH'
    )
      return 'CHF'
  }
  return 'EUR'
}
