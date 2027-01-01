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
/** The three faders. The endings and the last ten seconds are music too, like what plays in the lobby and at night. */
export type Fader = 'music' | 'voice' | 'effects'
export type Levels = Record<Fader, number>
/** Where a fader stands when nobody has touched it: as loud as it was made. Above that there is room for twice as loud. */
const NORMAL = 70
/** An ear hears this as even steps, all the way down to nothing. */
const loudnessOf = (level: number): number => (level / NORMAL) ** 2
/** The faders and the mute, kept on this laptop from game to game (Briggsy, 2027-01-01). */
const KEPT = 'gary-levels'
function keptSound(): { levels: Levels; muted: boolean } {
  const levels: Levels = { music: NORMAL, voice: NORMAL, effects: NORMAL }
  let muted = false
  try {
    // The every-seat page hands them over in the address: Chrome keeps what a board in a frame saved away from the same
    // board in a window of its own. Taken once, or a refresh would bring back what has been changed since.
    const given = new URLSearchParams(location.hash.slice(1)).get('sound')
    if (given) { localStorage.setItem(KEPT, given); history.replaceState(history.state, '', location.pathname + location.search) }
    const saved = JSON.parse(localStorage.getItem(KEPT) ?? '{}') as Partial<Levels & { muted: boolean }>
    for (const f of Object.keys(levels) as Fader[]) { const v = saved[f]; if (typeof v === 'number' && v >= 0 && v <= 100) levels[f] = v }
    muted = saved.muted === true
  } catch { /* then everything is as loud as it was made */ }
  return { levels, muted }
}
/** What is heard when a fader is let go. The music's is the lobby's: see `tryMusic`. */
const SAMPLE = { voice: 'line/pause-2', effects: 'effect/join' }
/** How long the music goes on after its fader stood still, where no music belongs. */
const TRY = 2_500

interface Playing { source: AudioBufferSourceNode; gain: GainNode }

export class Sound {
  private ctx = new AudioContext()
  /** Everything goes through here, so a voice over an orchestra never crackles. */
  private out = new DynamicsCompressorNode(this.ctx, { threshold: -2, knee: 0, ratio: 20, attack: 0.002, release: 0.2 })
  /** The mute button turns only this. Everything plays on underneath, so the sound comes back where the game is. */
  private volume = new GainNode(this.ctx)
  private kept = keptSound()
  private muted = this.kept.muted
  readonly levels = this.kept.levels
  private faders = { music: new GainNode(this.ctx), voice: new GainNode(this.ctx), effects: new GainNode(this.ctx) }
  private clips = new Map<string, AudioBuffer>()
  private played = new Set<string>()
  private last: Seen | null = null
  private talking: Playing | null = null
  /** When he opens his mouth: at an ending he waits for the last chord. */
  private talksAt = 0
  private queue: { words: AudioBuffer; wait: number }[] = []
  private music: Playing | null = null
  private hum: (Playing & { name: string }) | null = null
  private tried: Playing | null = null
  /** What the Voice fader plays. Never in his queue, where a real line would have to wait for it. */
  private sampled: Playing | null = null
  private tryEnds: ReturnType<typeof setTimeout> | undefined

  constructor(private readonly onChange: (heard: Heard) => void) {
    this.out.connect(this.volume).connect(this.ctx.destination)
    this.volume.gain.value = this.muted ? 0 : 1
    for (const f of Object.keys(this.faders) as Fader[]) { this.faders[f].gain.value = loudnessOf(this.levels[f]); this.faders[f].connect(this.out) }
    // The browser decides when sound may start. It is on when the browser says so, not when somebody clicked.
    this.ctx.onstatechange = () => { this.onChange(this.heard); if (this.on && this.last) this.setHum(this.last.view) }
    window.addEventListener('pointerdown', this.wake)
    window.addEventListener('keydown', this.key)
    this.keep() // the every-seat page hears what was saved here before, too
    const lines = Object.entries(LINES).flatMap(([moment, list]) => list.map((_, i) => `line/${moment}-${i + 1}`))
    for (const name of [...EFFECTS.map((e) => `effect/${e}`), ...Object.keys(HUMS).map((h) => `hum/${h}`), ...lines]) void this.load(name)
  }

  get on(): boolean { return this.ctx.state === 'running' }
  get heard(): Heard { return !this.on ? 'blocked' : this.muted ? 'muted' : 'on' }

  mute(muted: boolean): void {
    this.muted = muted
    this.keep()
    const { gain } = this.volume, t = this.ctx.currentTime
    gain.cancelScheduledValues(t)
    gain.setValueAtTime(gain.value, t)
    gain.linearRampToValueAtTime(muted ? 0 : 1, t + 0.15)
    this.onChange(this.heard)
  }

  private wake = (): void => { if (!this.on) void this.ctx.resume().catch(() => { /* still not allowed: the sign stays up */ }) }

  /** While a fader moves. Whoever moves one wants to hear something, so it also ends a mute. */
  setLevel(fader: Fader, level: number): void {
    this.levels[fader] = level
    this.faders[fader].gain.setTargetAtTime(loudnessOf(level), this.ctx.currentTime, 0.03)
    if (this.muted) this.mute(false)
    if (fader === 'music') this.tryMusic()
    this.keep()
  }

  private keep(): void {
    const sound = JSON.stringify({ ...this.levels, muted: this.muted })
    try { localStorage.setItem(KEPT, sound) } catch { /* it is only forgotten on a refresh */ }
    // Whoever opened this board, if it was the every-seat page, gives it to the next one.
    const page = (window.opener ?? (window.parent === window ? null : window.parent)) as Window | null
    page?.postMessage({ sound }, '*')
  }

  /** A fader was let go. Nothing is said over the narrator. */
  sample(fader: Fader): void {
    if (fader === 'music') return this.tryMusic()
    const clip = this.clips.get(SAMPLE[fader])
    if (!clip || !this.on) return
    if (fader === 'effects') this.start(clip, LOUD.effect, 'effects')
    else if (!this.talking || this.talksAt - this.ctx.currentTime > clip.duration) {
      this.endSample()
      this.sampled = this.start(clip, LOUD.voice, 'voice')
    }
  }

  /** Most screens have no music, and a fader that changes nothing seems broken. So the lobby's plays while it moves. */
  private tryMusic(): void {
    if (!this.on || this.hum || this.music) return
    const clip = this.clips.get('hum/lobby')
    if (!this.tried && clip) this.tried = this.start(clip, HUMS.lobby.loud, 'music')
    clearTimeout(this.tryEnds)
    this.tryEnds = setTimeout(() => this.endTry(), TRY)
  }

  private endSample(): void {
    if (this.sampled) this.fade(this.sampled)
    this.sampled = null
  }

  private endTry(): void {
    clearTimeout(this.tryEnds)
    if (this.tried) this.fade(this.tried)
    this.tried = null
  }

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
    // A machine whose own noise is missing still gets the pop.
    const name = cue.effect.startsWith('bot-') && !this.clips.has(`effect/${cue.effect}`) ? 'bubble' : cue.effect
    console.info('[sound]', cue.id, name, line ?? '')
    if (cue.effect === 'pause' || cue.effect === 'resume') this.hush()
    if (!this.on) return
    const effect = this.clips.get(`effect/${name}`)
    if (effect && isMusic(cue.effect)) {
      const mine = this.start(effect, LOUD.music, 'music')
      this.endTry()
      this.music = mine
      mine.source.onended = () => { if (this.music === mine) this.music = null }
    }
    else if (effect) this.start(effect, LOUD.effect, 'effects')
    const words = line && this.clips.get(`line/${line}`)
    if (words) { this.queue.push({ words, wait: effect && isEnding(cue.effect) ? effect.duration : BREATH }); if (!this.talking) this.speak() }
  }

  private speak(): void {
    const next = this.queue.shift()
    if (!next) return
    this.endSample()
    const mine = this.start(next.words, LOUD.voice, 'voice', next.wait)
    this.talking = mine
    this.talksAt = this.ctx.currentTime + next.wait
    // Only the line that is still his may hand over: one that was cut short ends later, and must not cut the next.
    mine.source.onended = () => { if (this.talking === mine) { this.talking = null; this.speak() } }
  }

  /** Whatever he was saying, and the music, belong to a phase that is over. */
  private hush(): void {
    this.queue = []
    if (this.talking) this.fade(this.talking)
    if (this.music) this.fade(this.music)
    this.endTry()
    this.endSample()
    this.talking = this.music = null
  }

  private setHum(view: PublicView): void {
    const name = humOf(view)
    if (this.hum && this.hum.name !== name) { this.fade(this.hum); this.hum = null }
    const clip = name && this.clips.get(`hum/${name}`)
    if (!name || !clip || this.hum || !this.on) return
    this.endTry()
    const { loud, turn } = HUMS[name]
    this.hum = { ...this.start(clip, loud, 'music'), name }
    const { source } = this.hum
    source.loop = true
    if (clip.duration > turn + 1) { source.loopStart = 0.5; source.loopEnd = 0.5 + turn }
  }

  private start(clip: AudioBuffer, loud: number, fader: Fader, wait = 0): Playing {
    const source = this.ctx.createBufferSource()
    const gain = this.ctx.createGain()
    source.buffer = clip
    gain.gain.value = loud
    source.connect(gain).connect(this.faders[fader])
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
    clearTimeout(this.tryEnds)
    void this.ctx.close().catch(() => {})
  }
}
