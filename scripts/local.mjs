// npm run local: Askbrief for one person on their own computer, without a login.
// It only listens on this computer. A tunnel can reach it, but visitors only get brief and review links.
import { spawnSync, spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import { createRequire } from 'node:module'

const next = createRequire(import.meta.url).resolve('next/dist/bin/next')
const args = process.argv.slice(2)
if (args.some((a) => /^(-H|--hostname)/.test(a))) {
  console.error('npm run local always uses this computer only. Use "npm start" to choose a hostname.')
  process.exit(1)
}

if (!existsSync('.next/BUILD_ID')) {
  const build = spawnSync(process.execPath, [next, 'build'], { stdio: 'inherit' })
  if (build.status !== 0) process.exit(build.status ?? 1)
}

const server = spawn(process.execPath, [next, 'start', ...args, '-H', '127.0.0.1'], {
  stdio: 'inherit',
  // Set here and not in .env.local, so the login can't be off while other computers can connect.
  env: { ...process.env, LOCAL_MODE: 'loopback', TRUST_PROXY: process.env.TRUST_PROXY || '1' },
})
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => server.kill(signal))
server.on('exit', (code) => process.exit(code ?? 0))
