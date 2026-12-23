import { useState } from 'react'
import { entryCopy } from '@ui/entryCopy'
import { Button } from '@ui/kit/Button'
import { OutLink } from '@ui/kit/OutLink'
import { TextLink, VaultCard, VaultPage } from '@ui/kit/VaultCard'
import { NewerVersionDoor } from '@ui/NewerVersionDoor'
import { EXTERNAL_LINKS } from './links'

/**
 * The cold-start frame — the brand-new user's first screen and the single home
 * of the married-couple precondition line. ONE calm entry, not a marketing
 * page: R1's question as the product's face, one orientation line, the
 * pre-flight note (the PRIMARY affordance for the ACA sourcing stall — D1
 * decided affordance (a), so arriving prepared beats looking things up mid-way), and one
 * action into question 1. The R13 honest-limits note is NOT re-owned here — it
 * lives app-wide (App's trailing caveat).
 *
 * Act 6 · RC19: drawn as the vault screens' login card (`src/ui/kit/VaultCard.tsx`): the wordmark, the question as the
 * page's h1, the orientation and the pre-flight note with its two quote links (the kit's `OutLink`, a new tab each),
 * "Start a new plan" as the blue primary, and the restore door as a quiet link beneath it.
 *
 * A SETUP KEPT IN THIS BROWSER (2026-12-19, `src/store/setupDraft.ts`) takes the primary's place: "Pick up where you left
 * off", with "Start over" beside it, which asks once because it deletes typed work. One this build can't open says so, and
 * is deleted only by that same ask. The restore door waits behind Start over: restoring a backup clears the store, so it
 * would drop the kept setup without a word.
 */
export function ColdStart({
  onBegin,
  onRestore,
  kept = 'none',
  onResume,
  onStartOver,
}: {
  onBegin: () => void
  onRestore: () => void
  /** `unreadable`: read, and this build cannot open them (a newer build's, or broken). `unread`: the read itself failed. */
  kept?: 'none' | 'kept' | 'unreadable' | 'unread'
  onResume?: () => void
  /** Deletes the kept entries; resolves false where that failed. */
  onStartOver?: () => Promise<boolean>
}) {
  const [asking, setAsking] = useState(false)
  const [failed, setFailed] = useState(false)
  // Once the ask has been answered, focus goes to the button that takes its place (each mounts anew), never to the page.
  const [answered, setAnswered] = useState(false)
  return (
    <VaultPage>
      <VaultCard wordmark={{ mark: entryCopy.shellMark, title: entryCopy.appTitle }} className="wide:max-w-[36rem]">
        <section className="flex flex-col gap-6" data-cold-start="">
          <div className="flex flex-col gap-3">
            <h1 className="text-chart-title font-semibold text-stone-900 wide:text-page-title compact:text-chart-title">{entryCopy.coldStartQuestion}</h1>
            <p className="text-intro text-stone-600">{entryCopy.coldStartOrientation}</p>
          </div>
          <aside className="flex flex-col gap-2 rounded-card border border-stone-300 bg-stone-100 p-4 text-body text-stone-900" data-cold-start-preflight="">
            <p>{entryCopy.coldStartPreflight}</p>
            <p className="text-label text-stone-600">
              {entryCopy.linkGetQuote} <OutLink href={EXTERNAL_LINKS.healthcareGov}>{entryCopy.linkHealthcareGov}</OutLink>
              {' · '}
              <OutLink href={EXTERNAL_LINKS.kffCalculator}>{entryCopy.linkKffCalculator}</OutLink>
            </p>
          </aside>
          {kept !== 'none' ? (
            <div className="flex flex-col gap-3" data-cold-start-kept={kept}>
              {asking ? (
                <div role="alertdialog" aria-labelledby="start-over-ask" aria-describedby="start-over-warn" className="flex flex-col gap-3">
                  <p id="start-over-ask" className="text-body font-semibold text-stone-900">
                    {entryCopy.coldStartStartOverAsk}
                  </p>
                  <p id="start-over-warn" className="text-body text-stone-600">
                    {entryCopy.coldStartStartOverWarn}
                  </p>
                  {failed ? (
                    <p role="alert" className="text-body font-semibold text-stone-900">
                      {entryCopy.coldStartStartOverFailed}
                    </p>
                  ) : null}
                  <div className="flex flex-wrap gap-3">
                    <Button
                      variant="primary"
                      autoFocus
                      onClick={() => {
                        setAnswered(true)
                        setAsking(false)
                      }}
                    >
                      {entryCopy.coldStartStartOverNo}
                    </Button>
                    <Button
                      variant="secondary"
                      onClick={() => {
                        setAnswered(true)
                        void onStartOver?.().then((deleted) => {
                          setFailed(!deleted)
                          if (deleted) setAsking(false)
                        })
                      }}
                    >
                      {entryCopy.coldStartStartOverYes}
                    </Button>
                  </div>
                </div>
              ) : (
                <>
                  <p className="text-body text-stone-600">
                    {kept === 'kept' ? entryCopy.coldStartResumeNote : kept === 'unread' ? entryCopy.coldStartUnread : entryCopy.coldStartUnreadable}
                  </p>
                  {/* Entries this build cannot open: the way on is a newer build, and it comes before the button that deletes them. */}
                  {kept === 'unreadable' ? <NewerVersionDoor variant="primary" /> : null}
                  <div className="flex flex-wrap gap-3">
                    {kept === 'kept' ? (
                      <Button variant="primary" onClick={() => onResume?.()}>
                        {entryCopy.coldStartResume}
                      </Button>
                    ) : null}
                    {/* A read that failed: the entries are on disk and nothing is typed here, so a reload loses nothing. */}
                    {kept === 'unread' ? (
                      <Button variant="primary" onClick={() => window.location.reload()}>
                        {entryCopy.restoreRetry}
                      </Button>
                    ) : null}
                    <Button
                      variant="secondary"
                      autoFocus={answered}
                      onClick={() => {
                        setFailed(false)
                        setAsking(true)
                      }}
                    >
                      {entryCopy.coldStartStartOver}
                    </Button>
                  </div>
                </>
              )}
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              <Button variant="primary" className="w-full" autoFocus={answered} onClick={onBegin}>
                {entryCopy.coldStartBegin}
              </Button>
              {/* The rare returning-but-wiped user's door — a quiet link BENEATH the primary, never a peer to it (R11
                  invited-not-nagged; back-nine-design: a subordinate affordance must not compete). A new/evicted device
                  probes no-vault → here, and a saved backup is the way back. */}
              <p className="flex flex-wrap items-center gap-x-2 text-body text-stone-600" data-cold-start-restore="">
                {entryCopy.coldStartRestorePrompt}
                <TextLink onClick={onRestore}>{entryCopy.coldStartRestoreAction}</TextLink>
              </p>
            </div>
          )}
        </section>
      </VaultCard>
    </VaultPage>
  )
}
