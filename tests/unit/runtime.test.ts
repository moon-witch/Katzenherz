import { test, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { inventory } from '../../ops/checks/runtime.mjs'
test('release inventory rejects inconsistent toolchains', () => {
  const node = readFileSync('.node-version', 'utf8').trim()
  const manager = JSON.parse(readFileSync('package.json', 'utf8')).packageManager.split('@')[1]
  expect(inventory(node, manager).bases).toHaveLength(3)
  expect(() => inventory('0.0.0', manager)).toThrow('Node')
  expect(() => inventory(node, '0.0.0')).toThrow('pnpm')
})
