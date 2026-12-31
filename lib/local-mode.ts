// Set by "npm run local" (loopback) or docker-compose.yml (docker). Both also limit the port to this computer.
const DOCKER = process.env.LOCAL_MODE === 'docker'
export const LOCAL_MODE = DOCKER || process.env.LOCAL_MODE === 'loopback'

const LOCAL_HOST = /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i
// Inside Docker, this computer shows up with a private address from Docker's own network.
const LOCAL_IP = DOCKER
  ? /^(::1|(::ffff:)?(127\.0\.0\.1|10\.[\d.]+|192\.168\.[\d.]+|172\.(1[6-9]|2\d|3[01])\.[\d.]+))$/i
  : /^(127\.0\.0\.1|::1|::ffff:127\.0\.0\.1)$/i
// Added by tunnels and proxies. A browser on this computer never sends them.
const PROXY_HEADERS = ['cf-connecting-ip', 'cf-ray', 'cdn-loop', 'forwarded', 'x-real-ip']

const all = (value: string | null, re: RegExp) => value === null || value.split(',').every((v) => re.test(v.trim()))

/**
 * Did this request come from a browser on this computer, and not through a tunnel?
 * Anything unclear counts as outside. Next.js fills in x-forwarded-* itself, so those may be present.
 */
export function isLocalRequest(h: Headers): boolean {
  return (
    LOCAL_HOST.test(h.get('host') ?? '') &&
    all(h.get('x-forwarded-host'), LOCAL_HOST) &&
    all(h.get('x-forwarded-for'), LOCAL_IP) &&
    !PROXY_HEADERS.some((name) => h.has(name)) &&
    // Another website open in the same browser must not use the missing login.
    !(h.get('sec-fetch-site') === 'cross-site' && h.get('sec-fetch-mode') !== 'navigate')
  )
}

/** What visitors from outside can open: client brief and review pages. */
export const isClientPath = (pathname: string) => /^\/(b|r)\/[^/]+(\/files)?$/.test(pathname)
