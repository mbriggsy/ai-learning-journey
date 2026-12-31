// Last night's film on the main board, one scene at a time. It is given the scene, and never looks at the clock.
import type { RoundResult } from '../server/views'
import type { Film, Scene } from './film'
import { captionOf, closingOf, type Choose } from './film-words'

/** Never call anything in here `out`, `ending`, `cards` or `vat-row`: those are other screens, with styles of their own. */
export function FilmScreen({ film, scene, seats, choose }: { film: Film; scene: Scene; seats: RoundResult['seats']; choose: Choose }) {
  const name = (seat: number) => seats[seat]!.name
  const [line1, line2] = scene.shape === 'closing' ? closingOf(film, seats, name, choose) : captionOf(film, scene, name)
  return (
    <div className="tv painted film" data-scene={scene.no} data-shape={scene.shape}>
      <section className="sign wall-screen panel"><h1>{line1}</h1>{line2 && <p>{line2}</p>}</section>
    </div>
  )
}
