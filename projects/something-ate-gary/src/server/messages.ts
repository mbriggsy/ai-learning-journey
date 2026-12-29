// The words screens and server say to each other. Anything a phone sends is checked here first.
import type { Pick } from '../game/questions'
import { MAX_PLAYERS, VATS } from '../game/roles'
import { TALK_MINUTES, type TalkMinutes } from '../game/round'
import type { PhoneView, PublicView } from './views'

export type FromScreen =
  | { type: 'tv' }                    // opening the TV page is the only way to make a room
  | { type: 'phone'; token: string }  // first message from every phone; the token gives back its seat
  | { type: 'join'; name: string }
  | { type: 'talk-length'; minutes: TalkMinutes }
  | { type: 'remove'; phaseNo: number; id: string }
  | { type: 'start' | 'next' | 'back-to-lobby' | 'call-vote' | 'pause' | 'resume' | 'ready' | 'got-it'; phaseNo: number }
  | { type: 'choose'; phaseNo: number; pick: Pick }
  | { type: 'vote'; phaseNo: number; seat: number }
  | { type: 'pong' }

export type ToScreen =
  | { type: 'tv-view'; now: number; view: PublicView; laptop: string | null }
  | { type: 'phone-view'; now: number; view: PhoneView }
  | { type: 'not-joined'; removed: boolean }
  | { type: 'no-room' }
  | { type: 'replaced' }
  | { type: 'problem'; text: string }
  | { type: 'ping' }

export const MAX_MESSAGE = 1024
export const ROOM_CODE = /^[BCDFGHJKLMNPQRSTVWXZ]{4}$/
const TOKEN = /^[0-9a-f]{32}$/

const isWhole = (n: unknown, max: number): n is number => Number.isInteger(n) && (n as number) >= 0 && (n as number) <= max
const isList = (x: unknown, max: number): x is number[] =>
  Array.isArray(x) && x.length >= 1 && x.length <= 2 && x.every((n) => isWhole(n, max))

/** Returns a clean message holding only known fields, or null for anything we don't recognize. */
export function parseMessage(raw: unknown): FromScreen | null {
  if (typeof raw !== 'string' || raw.length > MAX_MESSAGE) return null
  let m: Record<string, unknown>
  try { m = JSON.parse(raw) } catch { return null }
  if (typeof m !== 'object' || m === null || Array.isArray(m)) return null

  switch (m.type) {
    case 'tv': case 'pong': return { type: m.type }
    case 'phone': return typeof m.token === 'string' && TOKEN.test(m.token) ? { type: 'phone', token: m.token } : null
    case 'join': return typeof m.name === 'string' && m.name.length <= 200 ? { type: 'join', name: m.name } : null
    case 'talk-length': {
      const minutes = TALK_MINUTES.find((t) => t === m.minutes)
      return minutes ? { type: 'talk-length', minutes } : null
    }
  }

  const { phaseNo } = m
  if (!isWhole(phaseNo, 1e9)) return null
  switch (m.type) {
    case 'start': case 'next': case 'back-to-lobby': case 'call-vote': case 'pause': case 'resume': case 'ready': case 'got-it':
      return { type: m.type, phaseNo }
    case 'remove': return typeof m.id === 'string' && m.id.length <= 40 ? { type: 'remove', phaseNo, id: m.id } : null
    case 'vote': return isWhole(m.seat, MAX_PLAYERS - 1) ? { type: 'vote', phaseNo, seat: m.seat } : null
    case 'choose': {
      const p = m.pick as Record<string, unknown> | null
      if (typeof p !== 'object' || p === null) return null
      if (p.kind === 'seats' && isList(p.seats, MAX_PLAYERS - 1)) return { type: 'choose', phaseNo, pick: { kind: 'seats', seats: p.seats } }
      if (p.kind === 'vats' && isList(p.vats, VATS - 1)) return { type: 'choose', phaseNo, pick: { kind: 'vats', vats: p.vats } }
      return null
    }
    default: return null
  }
}
