// The main board's sounds: effects over the top, and one narrator who never talks over himself. Phones stay silent.
// Clips are not in this public repo (plan 004, Sound). One that is missing is skipped: every word is on the screen too.
import type { PublicView } from '../server/views'
import { cues, type Cue, type Effect, type Seen } from './cues'
import { LINES, type Moment } from './lines'

const EFFECTS: Effect[] = ['join', 'deal', 'night', 'morning', 'ten-left', 'vote', 'thud', 'somebody-out', 'nobody-out', 'win-crew', 'win-monster', 'win-superfan', 'win-leaver', 'win-nobody', 'pause', 'resume']
const HUMS = { night: 'night', lobby: 'lobby' } as const
/** The effect goes first, then he speaks. */
const BREATH = 0.55
const FADE = 0.35
const LOUD = { effect: 0.8, voice: 1, hum: 0.16 }

/** Which of a moment's lines. A refresh gives the same one, and the next round another. */
export function lineNo(moment: Moment, code: string, round: number): number {
  // One step on from a start that is the same all evening, so no line comes back before the others were heard.
  const start = [...(code + moment)].reduce((sum, c) => (sum * 31 + c.charCodeAt(0)) % 9973, 7)
  return (start + round) % LINES[moment].length
}

interface Playing { source: AudioBufferSourceNode; gain: GainNode }

export class Sound {
  private ctx = new AudioContext()
  private clips = new Map<string, AudioBuffer>()
  private played = new Set<string>()
  private last: Seen | null = null
  private talking: Playing | null = null
  private queue: AudioBuffer[] = []
  private hum: (Playing & { name: string }) | null = null

  constructor(private readonly onChange: (on: boolean) => void) {
    // The browser decides when sound may start. It is on when the browser says so, not when somebody clicked.
    this.ctx.onstatechange = () => { this.onChange(this.on); if (this.on && this.last) this.setHum(this.last.view) }
    for (const event of ['pointerdown', 'keydown']) window.addEventListener(event, this.wake)
    const lines = Object.entries(LINES).flatMap(([moment, list]) => list.map((_, i) => `line/${moment}-${i + 1}`))
    for (const name of [...EFFECTS.map((e) => `effect/${e}`), ...Object.values(HUMS).map((h) => `hum/${h}`), ...lines]) void this.load(name)
  }

  get on(): boolean { return this.ctx.state === 'running' }

  private wake = (): void => { if (!this.on) void this.ctx.resume().catch(() => { /* still not allowed: the sign stays up */ }) }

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
    for (const cue of cues(last, next)) this.play(cue, next.view)
  }

  private play(cue: Cue, view: PublicView): void {
    if (this.played.has(cue.id)) return // the clock was set back a little
    this.played.add(cue.id)
    const line = cue.line && `${cue.line}-${lineNo(cue.line, view.code, Math.floor((view.phaseNo + (view.pausedAt ?? 0)) / 5)) + 1}`
    console.info('[sound]', cue.id, cue.effect, line ?? '')
    if (cue.effect === 'pause') this.hush()
    if (!this.on) return
    const effect = this.clips.get(`effect/${cue.effect}`)
    if (effect) this.start(effect, LOUD.effect)
    const words = line && this.clips.get(`line/${line}`)
    if (words) { this.queue.push(words); if (!this.talking) this.speak() }
  }

  private speak(): void {
    const next = this.queue.shift()
    if (!next) return
    const mine = this.start(next, LOUD.voice, BREATH)
    this.talking = mine
    // Only the line that is still his may hand over: one that was cut short ends later, and must not cut the next.
    mine.source.onended = () => { if (this.talking === mine) { this.talking = null; this.speak() } }
  }

  /** Whatever he was saying belongs to a phase that is over. */
  private hush(): void {
    this.queue = []
    if (this.talking) this.fade(this.talking)
    this.talking = null
  }

  private setHum(view: PublicView): void {
    const name = view.pausedAt === null && view.phase in HUMS ? HUMS[view.phase as keyof typeof HUMS] : null
    if (this.hum && this.hum.name !== name) { this.fade(this.hum); this.hum = null }
    const clip = name && this.clips.get(`hum/${name}`)
    if (!clip || this.hum || !this.on) return
    this.hum = { ...this.start(clip, LOUD.hum), name }
    this.hum.source.loop = true
  }

  private start(clip: AudioBuffer, loud: number, wait = 0): Playing {
    const source = this.ctx.createBufferSource()
    const gain = this.ctx.createGain()
    source.buffer = clip
    gain.gain.value = loud
    source.connect(gain).connect(this.ctx.destination)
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
    for (const event of ['pointerdown', 'keydown']) window.removeEventListener(event, this.wake)
    void this.ctx.close().catch(() => {})
  }
}
