// Mirrors docs/specs/user-rbac.md; a user may hold several roles
export const ROLES = import.meta.env.VITE_ROLES.split(',') || '' as const
export type Role = (typeof ROLES)[number]

export interface SessionUser {
  id: string
  username: string
  email: string
  fullName: string
  roles: Role[]
}

// ASP.NET writes ClaimTypes.Role under its full URI; a single role is a string, several are an array
const ROLE_CLAIM = 'http://schemas.microsoft.com/ws/2008/06/identity/claims/role'

interface AccessTokenClaims {
  sub?: string
  unique_name?: string
  email?: string
  name?: string
  role?: string | string[]
  [ROLE_CLAIM]?: string | string[]
}

function decodeSegment(segment: string) {
  const base64 = segment.replace(/-/g, '+').replace(/_/g, '/')
  const bytes = Uint8Array.from(atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, '=')), (char) => char.charCodeAt(0))
  return JSON.parse(new TextDecoder().decode(bytes)) as AccessTokenClaims
}

// Reads the claims for display and route gating only; the backend still verifies the signature
export function decodeAccessToken(token: string): SessionUser | null {
  try {
    const claims = decodeSegment(token.split('.')[1] ?? '')
    if (!claims.sub) return null
    const rawRoles = claims[ROLE_CLAIM] ?? claims.role ?? []
    const roles = (Array.isArray(rawRoles) ? rawRoles : [rawRoles])
      .map((role) => role.toUpperCase())
      .filter((role): role is Role => (ROLES as readonly string[]).includes(role))
    return {
      id: claims.sub,
      username: claims.unique_name ?? '',
      email: claims.email ?? '',
      fullName: claims.name ?? claims.unique_name ?? '',
      roles,
    }
  } catch {
    return null
  }
}

// Encodes claims the same way the backend does; used by the mock API only (the signature is fake)
export function encodeMockAccessToken(user: SessionUser, expiresAt: Date) {
  const encode = (value: object) =>
    btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(value))))
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '')
  const claims = {
    sub: user.id,
    unique_name: user.username,
    email: user.email,
    name: user.fullName,
    [ROLE_CLAIM]: user.roles.length === 1 ? user.roles[0] : user.roles,
    exp: Math.floor(expiresAt.getTime() / 1000),
  }
  return `${encode({ alg: 'none', typ: 'JWT' })}.${encode(claims)}.mock`
}
