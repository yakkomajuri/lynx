// Which macOS login a process belongs to. The service outlives the window, and so can outlive a
// logout, after which macOS no longer answers it for what belongs to the login: agents started under it
// cannot read the Keychain (Claude Code asks to sign in, again and again) or preferences (Codex fails
// with "Failed to synchronize managed preferences"). The service notes the login it was started in, and
// a window in a later one replaces it.
import { execFileSync } from 'node:child_process'

/** The session id in what `launchctl print gui/<uid>` says. */
export const sessionIn = (listing: string): string | undefined => /^\s*asid = (\d+)\s*$/m.exec(listing)?.[1]

/** The user's desktop login at this moment, or undefined where there is none (a server) or it cannot be told. */
export function loginSession(): string | undefined {
  if (process.platform !== 'darwin' || !process.getuid) return undefined
  try {
    return sessionIn(execFileSync('/bin/launchctl', ['print', `gui/${process.getuid()}`], { encoding: 'utf8', timeout: 3000, maxBuffer: 16 * 1024 * 1024, stdio: ['ignore', 'pipe', 'ignore'] }))
  } catch {
    return undefined
  }
}

interface Origin {
  build: string
  session?: string
}
/** Why a window replaces the service it found, if it does. A login either side cannot tell is no reason. */
export const outdated = (service: Origin, window: Origin): string | undefined =>
  service.build !== window.build ? 'another build' : service.session && window.session && service.session !== window.session ? 'from an earlier login' : undefined
