// The words screens and server say to each other. Anything a phone sends is checked here first.
import type { Said } from '../game/claims'
import type { Pick } from '../game/questions'
import { MAX_PLAYERS, ROLES, VATS, type Role } from '../game/roles'
import { TALK_MINUTES, type TalkMinutes } from '../game/round'
import type { Fact, PhoneView, PublicView } from './views'

export type FromScreen =
  | { type: 'tv' }                    // opening the TV page is the only way to make a room
  | { type: 'phone'; token: string }  // first message from every phone; the token gives back its seat
  | { type: 'join'; name: string }
  | { type: 'talk-length'; minutes: TalkMinutes }
  | { type: 'remove'; phaseNo: number; id: string }
  | { type: 'fill'; phaseNo: number; to: number }
  | { type: 'start' | 'next' | 'back-to-lobby' | 'call-vote' | 'pause' | 'resume' | 'ready'; phaseNo: number }
  | { type: 'choose'; phaseNo: number; pick: Pick }
  | { type: 'vote'; phaseNo: number; seat: number }
  | { type: 'say'; phaseNo: number; says: Said[] }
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

const isSeat = (n: unknown): n is number => isWhole(n, MAX_PLAYERS - 1)
const isVat = (n: unknown): n is number => isWhole(n, VATS - 1)
const isRole = (r: unknown): r is Role => ROLES.includes(r as Role)
const isTwo = <T,>(x: unknown, each: (v: unknown) => v is T): x is [T, T] => Array.isArray(x) && x.length === 2 && x.every(each)

/** What a crew card's player can be told in the night, and so can claim. Every field by itself. */
function readFact(f: Record<string, unknown> | null | undefined): Fact | null {
  switch (f?.type) {
    case 'pair-meets': return Array.isArray(f.others) && f.others.length < MAX_PLAYERS && f.others.every(isSeat) ? { type: f.type, others: f.others } : null
    case 'psychic-player': return isSeat(f.target) && isRole(f.saw) ? { type: f.type, target: f.target, saw: f.saw } : null
    case 'psychic-vats': return isTwo(f.vats, isVat) && isTwo(f.saw, isRole) ? { type: f.type, vats: f.vats, saw: f.saw } : null
    case 'thief-steals': return isSeat(f.target) && isRole(f.got) ? { type: f.type, target: f.target, got: f.got } : null
    case 'tech-swaps': return isTwo(f.targets, isSeat) ? { type: f.type, targets: f.targets } : null
    case 'chief-swaps': return isVat(f.vat) ? { type: f.type, vat: f.vat } : null
    case 'guard-checks': return isRole(f.saw) ? { type: f.type, saw: f.saw } : null
    default: return null
  }
}

/** What a phone may say. Reasons, replies, questions and jokes are for machines, so a phone that sends one says nothing. */
function readSaid(s: Record<string, unknown> | null): Said | null {
  switch (s?.is) {
    case 'dealt': return isRole(s.role) ? { is: 'dealt', role: s.role } : null
    case 'copied': return isSeat(s.seat) && isRole(s.role) ? { is: 'copied', seat: s.seat, role: s.role } : null
    case 'night': { const fact = readFact(s.fact as Record<string, unknown>); return fact && { is: 'night', fact } }
    case 'suspect': return isSeat(s.seat) && (s.why ?? null) === null ? { is: 'suspect', seat: s.seat, why: null } : null
    case 'nobody': return { is: 'nobody' }
    default: return null
  }
}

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
    case 'start': case 'next': case 'back-to-lobby': case 'call-vote': case 'pause': case 'resume': case 'ready':
      return { type: m.type, phaseNo }
    case 'remove': return typeof m.id === 'string' && m.id.length <= 40 ? { type: 'remove', phaseNo, id: m.id } : null
    case 'fill': return isWhole(m.to, MAX_PLAYERS) ? { type: 'fill', phaseNo, to: m.to } : null
    case 'say': {
      if (!Array.isArray(m.says) || m.says.length < 1 || m.says.length > 3 || 'joke' in m) return null
      const says = m.says.map((s: unknown) => readSaid(s as Record<string, unknown> | null))
      return says.every((s) => s !== null) ? { type: 'say', phaseNo, says } : null
    }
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
