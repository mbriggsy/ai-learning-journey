// The main board's sounds: effects over the top, and one narrator who never talks over himself. Phones stay silent.
// Clips are not in this public repo (plan 004, Sound). One that is missing is skipped: every word is on the screen too.
import type { PublicView } from '../server/views'
import { roundNo } from './beats'
import { EFFECTS, cues, once, type Cue, type Effect, type Seen } from './cues'
import { LINES, type Moment } from './lines'

/** The quiet music under a phase: how loud, and how long one turn of it is, in seconds. The night's gives nobody away: it
 *  is even from end to end. The file goes on a little longer than its turn, because an mp3 always has a gap at its two ends. */
const HUMS = { night: { loud: 0.2, turn: 40 }, lobby: { loud: 0.35, turn: 280 } } as const
/** The music a phase has. Question 1 is night as well, and the night's music runs on through both questions. */
export const humOf = ({ phase, pausedAt }: Pick<PublicView, 'phase' | 'pausedAt'>): keyof typeof HUMS | null => {
  const name = phase === 'copy' ? 'night' : phase
  return pausedAt === null && name in HUMS ? name as keyof typeof HUMS : null
}
/** The effect goes first, then he speaks. */
const BREATH = 0.55
const FADE = 0.35
/** An ending is a whole piece of music: he waits until the last chord has rung out, and says his line into the silence. */
const isEnding = (effect: Effect): boolean => effect.startsWith('win-')
/** Music stops with its phase, or when the clock does. */
const isMusic = (effect: Effect): boolean => isEnding(effect) || effect === 'ten-left'
const LOUD = { effect: 0.8, music: 1, voice: 0.8 }

/** Which of a moment's lines. A refresh gives the same one, and the next round another. */
export function lineNo(moment: Moment, code: string, round: number): number {
  // One step on from a start that is the same all evening, so no line comes back before the others were heard.
  const start = [...(code + moment)].reduce((sum, c) => (sum * 31 + c.charCodeAt(0)) % 9973, 7)
  return (start + round) % LINES[moment].length
}

/** The clip he says for a cue. Somebody who does the same a second time in one film gets the next line. */
export const clipOf = (line: Moment, view: Pick<PublicView, 'code' | 'phaseNo' | 'pausedAt'>, again = 0): string =>
  `${line}-${lineNo(line, view.code, roundNo(view.phaseNo + (view.pausedAt ?? 0)) + again) + 1}`

/** What the board says about its sound: the browser hasn't allowed it yet, somebody muted it, or it plays. */
export type Heard = 'blocked' | 'muted' | 'on'
/** Muted stays muted when the page is refreshed, and a new evening starts with sound. */
const MUTED = 'gary-muted'
const remembered = (): boolean => { try { return sessionStorage.getItem(MUTED) === 'yes' } catch { return false } }

interface Playing { source: AudioBufferSourceNode; gain: GainNode }

export class Sound {
  private ctx = new AudioContext()
  /** Everything goes through here, so a voice over an orchestra never crackles. */
  private out = new DynamicsCompressorNode(this.ctx, { threshold: -2, knee: 0, ratio: 20, attack: 0.002, release: 0.2 })
  /** The mute button turns only this. Everything plays on underneath, so the sound comes back where the game is. */
  private volume = new GainNode(this.ctx)
  private muted = remembered()
  private clips = new Map<string, AudioBuffer>()
  private played = new Set<string>()
  private last: Seen | null = null
  private talking: Playing | null = null
  private queue: { words: AudioBuffer; wait: number }[] = []
  private music: Playing | null = null
  private hum: (Playing & { name: string }) | null = null

  constructor(private readonly onChange: (heard: Heard) => void) {
    this.out.connect(this.volume).connect(this.ctx.destination)
    this.volume.gain.value = this.muted ? 0 : 1
    // The browser decides when sound may start. It is on when the browser says so, not when somebody clicked.
    this.ctx.onstatechange = () => { this.onChange(this.heard); if (this.on && this.last) this.setHum(this.last.view) }
    window.addEventListener('pointerdown', this.wake)
    window.addEventListener('keydown', this.key)
    const lines = Object.entries(LINES).flatMap(([moment, list]) => list.map((_, i) => `line/${moment}-${i + 1}`))
    for (const name of [...EFFECTS.map((e) => `effect/${e}`), ...Object.keys(HUMS).map((h) => `hum/${h}`), ...lines]) void this.load(name)
  }

  get on(): boolean { return this.ctx.state === 'running' }
  get heard(): Heard { return !this.on ? 'blocked' : this.muted ? 'muted' : 'on' }

  mute(muted: boolean): void {
    this.muted = muted
    try { sessionStorage.setItem(MUTED, muted ? 'yes' : 'no') } catch { /* it is only forgotten on a refresh */ }
    const { gain } = this.volume, t = this.ctx.currentTime
    gain.cancelScheduledValues(t)
    gain.setValueAtTime(gain.value, t)
    gain.linearRampToValueAtTime(muted ? 0 : 1, t + 0.15)
    this.onChange(this.heard)
  }

  private wake = (): void => { if (!this.on) void this.ctx.resume().catch(() => { /* still not allowed: the sign stays up */ }) }

  /** Any key lets the sound in. After that, M is the mute button. */
  private key = (e: KeyboardEvent): void => {
    if (!this.on) this.wake()
    else if (e.key.toLowerCase() === 'm' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) this.mute(!this.muted)
  }

  private async load(name: string): Promise<void> {
    try {
      const answer = await fetch(`/sound/${name}.mp3`)
      if (!answer.ok) return
      this.clips.set(name, await this.ctx.decodeAudioData(await answer.arrayBuffer()))
      if (this.last) this.setHum(this.last.view)
    } catch { /* not a sound: skipped, like one that is missing */ }
  }

  /** Called with every new view, and on every tick of the clock. The first look plays nothing. */
  look(next: Seen): void {
    const last = this.last
    if (this.last && this.last.view.phaseNo !== next.view.phaseNo) this.hush()
    this.last = next
    this.setHum(next.view)
    for (const cue of once(cues(last, next))) this.play(cue, next.view)
  }

  private play(cue: Cue, view: PublicView): void {
    if (this.played.has(cue.id)) return // the clock was set back a little
    this.played.add(cue.id)
    const line = cue.line && clipOf(cue.line, view, cue.again)
    console.info('[sound]', cue.id, cue.effect, line ?? '')
    if (cue.effect === 'pause' || cue.effect === 'resume') this.hush()
    if (!this.on) return
    const effect = this.clips.get(`effect/${cue.effect}`)
    if (effect && isMusic(cue.effect)) this.music = this.start(effect, LOUD.music)
    else if (effect) this.start(effect, LOUD.effect)
    const words = line && this.clips.get(`line/${line}`)
    if (words) { this.queue.push({ words, wait: effect && isEnding(cue.effect) ? effect.duration : BREATH }); if (!this.talking) this.speak() }
  }

  private speak(): void {
    const next = this.queue.shift()
    if (!next) return
    const mine = this.start(next.words, LOUD.voice, next.wait)
    this.talking = mine
    // Only the line that is still his may hand over: one that was cut short ends later, and must not cut the next.
    mine.source.onended = () => { if (this.talking === mine) { this.talking = null; this.speak() } }
  }

  /** Whatever he was saying, and the music, belong to a phase that is over. */
  private hush(): void {
    this.queue = []
    if (this.talking) this.fade(this.talking)
    if (this.music) this.fade(this.music)
    this.talking = this.music = null
  }

  private setHum(view: PublicView): void {
    const name = humOf(view)
    if (this.hum && this.hum.name !== name) { this.fade(this.hum); this.hum = null }
    const clip = name && this.clips.get(`hum/${name}`)
    if (!name || !clip || this.hum || !this.on) return
    const { loud, turn } = HUMS[name]
    this.hum = { ...this.start(clip, loud), name }
    const { source } = this.hum
    source.loop = true
    if (clip.duration > turn + 1) { source.loopStart = 0.5; source.loopEnd = 0.5 + turn }
  }

  private start(clip: AudioBuffer, loud: number, wait = 0): Playing {
    const source = this.ctx.createBufferSource()
    const gain = this.ctx.createGain()
    source.buffer = clip
    gain.gain.value = loud
    source.connect(gain).connect(this.out)
    source.start(this.ctx.currentTime + wait)
    return { source, gain }
  }

  private fade({ source, gain }: Playing): void {
    const t = this.ctx.currentTime
    gain.gain.setValueAtTime(gain.gain.value, t)
    gain.gain.linearRampToValueAtTime(0, t + FADE)
    source.stop(t + FADE)
  }

  close(): void {
    window.removeEventListener('pointerdown', this.wake)
    window.removeEventListener('keydown', this.key)
    void this.ctx.close().catch(() => {})
  }
}
