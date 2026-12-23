/**
 * The way back into a saved plan, driven on the SCREENS of the built app (finish plan, step 9): the first Save with a
 * downloaded backup, the recovery word when the passphrase is lost, and the restore from the backup file on a device
 * that has lost everything.
 *
 * Why it exists: the store's own loop is proven on real IndexedDB (`vault.spec.ts`) and Save, reload and unlock are
 * driven on screen in the shell arm (`csp.spec.ts`), but nothing pressed the recovery or the restore screens. Those
 * two are the only way back to a real plan, so they are walked here on every push.
 *
 * One arm, one plan: each leg opens what the leg before it left.
 */
import { test, expect, type Page } from '@playwright/test'
import { copyFileSync, mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { driveIntakeToResult } from './intakeDrive'
import { copy } from '../src/ui/copy'

/** Four made-up credentials that clear the floor and differ from each other. */
const FIRST_PASSPHRASE = 'plinth otter vivid casket 92 lampoon'
const RECOVERY_WORD = 'lattice harbor cinder vellum 48 thicket'
const SECOND_PASSPHRASE = 'quarry mitten lunar bishop 37 sprocket'
const THIRD_PASSPHRASE = 'ember walnut fjord canopy 64 trellis'

const home = (page: Page) => page.getByRole('heading', { level: 1, name: copy.shellPageSnapshot })

/** The unlock card: the passphrase, then Open. */
async function unlockWith(page: Page, passphrase: string): Promise<void> {
  await expect(page.getByRole('heading', { name: copy.unlockHeading }), 'the unlock card never came').toBeVisible({ timeout: 30_000 })
  await page.getByLabel(copy.unlockLabel, { exact: true }).fill(passphrase)
  await page.getByRole('button', { name: copy.unlockButton, exact: true }).click()
}

/** From an opened plan to its home: the "are these still your numbers?" gate, when it stands, then the home. */
async function reachHome(page: Page): Promise<void> {
  const affirm = page.getByRole('button', { name: new RegExp(`^(${copy.reentryAffirmCta}|${copy.reentryAffirmCtaPlan})$`) })
  await expect(affirm.or(home(page)).first(), 'the plan never opened').toBeVisible({ timeout: 90_000 })
  if (await affirm.isVisible()) await affirm.click()
  await expect(home(page), 'the opened plan never reached the home').toBeVisible({ timeout: 120_000 })
}

/** The two names typed at the start are the plan's own: the Family page shows them only if the saved plan came back. */
async function expectThePlan(page: Page): Promise<void> {
  await page.goto('/#/profile/family')
  for (const name of ['Pat', 'Sam']) await expect(page.locator('[data-profile-card]').filter({ hasText: name }).first(), `${name} is not in the opened plan`).toBeVisible({ timeout: 30_000 })
}

/** The set-a-new-passphrase step that ends both the recovery and the restore. */
async function setNewPassphrase(page: Page, passphrase: string): Promise<void> {
  await expect(page.getByRole('heading', { name: copy.recoverNewPassHeading }), 'the new-passphrase step never came').toBeVisible({ timeout: 60_000 })
  await page.getByLabel(copy.passphraseLabel, { exact: true }).fill(passphrase)
  await page.getByLabel(copy.passphraseConfirmLabel, { exact: true }).fill(passphrase)
  await page.getByRole('button', { name: copy.recoverNewPassButton, exact: true }).click()
}

test('a saved plan comes back three ways on screen: the passphrase, the recovery word, and the backup file on a wiped device', async ({ page, context }) => {
  test.setTimeout(480_000)

  // A built copy has no dev door: a `?vault=` or `?seed=` link plants nothing, so the page is the plain cold start (U24).
  await page.goto('/?vault=yearrec&seed=surplus')
  await expect(page.getByRole('button', { name: copy.coldStartBegin }), 'a dev link did something on a built copy').toBeVisible({ timeout: 30_000 })
  await expect(page.getByRole('heading', { name: copy.unlockHeading }), 'a dev link planted a saved plan on a built copy').toHaveCount(0)

  // A plan, complete, on its home.
  await driveIntakeToResult(page)
  await expect(home(page)).toBeVisible({ timeout: 120_000 })

  // The first Save, from the lock menu: the passphrase, the recovery word, and the backup taken as a FILE.
  await page.getByRole('button', { name: new RegExp(`^${copy.lockMenuLabel}`) }).click()
  await page.getByRole('menuitem', { name: new RegExp(`^(${copy.saveCta}|${copy.saveCtaPlan})$`) }).click()
  const saveDrawer = page.getByRole('dialog', { name: copy.saveDrawerTitle })
  await expect(saveDrawer, 'the save drawer never opened').toBeVisible()
  await saveDrawer.getByLabel(copy.passphraseLabel, { exact: true }).fill(FIRST_PASSPHRASE)
  await saveDrawer.getByLabel(copy.passphraseConfirmLabel, { exact: true }).fill(FIRST_PASSPHRASE)
  await saveDrawer.getByRole('button', { name: copy.flowNext, exact: true }).click()
  await expect(saveDrawer.getByRole('heading', { name: copy.recoveryHeading })).toBeVisible({ timeout: 30_000 })
  await saveDrawer.getByLabel(copy.recoveryLabel, { exact: true }).fill(RECOVERY_WORD)
  await saveDrawer.getByLabel(copy.recoveryConfirmLabel, { exact: true }).fill(RECOVERY_WORD)
  await saveDrawer.getByRole('button', { name: copy.flowNext, exact: true }).click()
  await expect(saveDrawer.getByRole('heading', { name: copy.exportHeading }), 'the commit never reached the backup step').toBeVisible({ timeout: 60_000 })
  const [download] = await Promise.all([page.waitForEvent('download'), saveDrawer.getByRole('link', { name: copy.exportDownload, exact: true }).click()])
  const backupFile = await download.path()
  expect(backupFile, 'the backup never arrived as a file').toBeTruthy()
  // To freeze this build's backup as a fixture (`src/store/__tests__/frozenBackup.test.ts`): MINT_BACKUP=<path>.
  if (process.env.MINT_BACKUP) {
    mkdirSync(dirname(process.env.MINT_BACKUP), { recursive: true })
    copyFileSync(backupFile, process.env.MINT_BACKUP)
  }
  await expect(saveDrawer.locator('[data-export-confirm]'), 'the drawer never said the backup was downloaded').toHaveText(copy.exportDownloaded)
  await saveDrawer.getByRole('button', { name: copy.exportFinish, exact: true }).click()
  await expect(saveDrawer.getByRole('heading', { name: copy.savedHeading })).toBeVisible()
  await saveDrawer.getByRole('button', { name: new RegExp(`^(${copy.savedDone}|${copy.savedDonePlan})$`) }).click()
  await expect(saveDrawer, 'the save drawer never closed').toHaveCount(0)

  // 1. The passphrase. A reload finds the saved plan; the passphrase opens it, whole.
  await page.reload()
  await unlockWith(page, FIRST_PASSPHRASE)
  await reachHome(page)
  await expectThePlan(page)

  // 2. The recovery word, for a passphrase that is lost. A wrong word is refused in words; the right one opens the plan
  //    and asks for a new passphrase.
  await page.goto('/')
  await expect(page.getByRole('heading', { name: copy.unlockHeading })).toBeVisible({ timeout: 30_000 })
  await page.getByRole('button', { name: copy.unlockForgot, exact: true }).click()
  await expect(page.getByRole('heading', { name: copy.recoverHeading })).toBeVisible()
  const word = page.getByLabel(copy.recoverPassphraseLabel, { exact: true })
  await word.fill('not the recovery word at all')
  await page.getByRole('button', { name: copy.recoverButton, exact: true }).click()
  await expect(page.getByRole('alert').filter({ hasText: copy.unlockWrongCredential }), 'the refused recovery word said nothing').toBeVisible({ timeout: 30_000 })
  await word.fill(RECOVERY_WORD)
  await page.getByRole('button', { name: copy.recoverButton, exact: true }).click()
  await setNewPassphrase(page, SECOND_PASSPHRASE)
  await reachHome(page)
  await expectThePlan(page)

  // The new passphrase is the one that opens it now, and the lost one is refused.
  await page.goto('/')
  await unlockWith(page, FIRST_PASSPHRASE)
  await expect(page.getByRole('alert').filter({ hasText: copy.unlockWrongCredential }), 'the replaced passphrase still opened the plan').toBeVisible({ timeout: 30_000 })
  await unlockWith(page, SECOND_PASSPHRASE)
  await reachHome(page)

  // 3. The backup file, on a device that has lost everything: the saved plan is wiped from this browser (as a cleared
  //    or new device has none), and the cold start's restore brings it back from the file and the recovery word.
  await page.goto('about:blank')
  const cdp = await context.newCDPSession(page)
  await cdp.send('Storage.clearDataForOrigin', { origin: new URL(test.info().project.use.baseURL ?? '').origin, storageTypes: 'indexeddb' })
  await page.goto('/')
  await expect(page.getByRole('button', { name: copy.coldStartBegin }), '[non-vacuity] the wipe left a saved plan behind').toBeVisible({ timeout: 30_000 })
  await page.getByRole('button', { name: copy.coldStartRestoreAction, exact: true }).click()
  await expect(page.getByRole('heading', { name: copy.restoreHeading })).toBeVisible()
  await page.getByLabel(copy.restoreFileLabel, { exact: true }).setInputFiles(backupFile)
  await page.getByRole('button', { name: copy.flowNext, exact: true }).click()
  await page.getByLabel(copy.recoverPassphraseLabel, { exact: true }).fill(RECOVERY_WORD)
  await page.getByRole('button', { name: copy.flowNext, exact: true }).click()
  await setNewPassphrase(page, THIRD_PASSPHRASE)
  await reachHome(page)
  await expectThePlan(page)

  // The restored plan is saved on this device again: a reload asks for the passphrase set at the restore.
  await page.goto('/')
  await unlockWith(page, THIRD_PASSPHRASE)
  await reachHome(page)
  await expectThePlan(page)
})
