/**
 * The way back into a saved plan, driven on the SCREENS of the built app (finish plan, step 9): the first Save with a
 * downloaded backup, the recovery word when the passphrase is lost, the restore from the backup file over a plan that
 * went bad on the disk, and the same restore on a device that has lost everything. Then the plan that lost ONE of the two
 * records its credentials open: the credential that is left opens it, and the lost one is set again. Last, the one delete
 * of a saved plan: the ask over a plan nothing can read, kept once and then deleted.
 *
 * Why it exists: the store's own loop is proven on real IndexedDB (`vault.spec.ts`) and Save, reload and unlock are
 * driven on screen in the shell arm (`csp.spec.ts`), but nothing pressed the recovery or the restore screens. Those
 * two are the only way back to a real plan, so they are walked here on every push.
 *
 * One arm, one plan: each leg opens what the leg before it left.
 */
import { test, expect, type BrowserContext, type Page } from '@playwright/test'
import { copyFileSync, mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { driveIntakeToResult } from './intakeDrive'
import { VAULT_DB_NAME, VAULT_STORE_NAME } from '../src/shared/model'
import { copy } from '../src/ui/copy'

/** Eight made-up credentials that clear the floor and differ from each other. */
const FIRST_PASSPHRASE = 'plinth otter vivid casket 92 lampoon'
const RECOVERY_WORD = 'lattice harbor cinder vellum 48 thicket'
const SECOND_PASSPHRASE = 'quarry mitten lunar bishop 37 sprocket'
const THIRD_PASSPHRASE = 'ember walnut fjord canopy 64 trellis'
const FOURTH_PASSPHRASE = 'cobalt hedge marlin tundra 58 quiver'
const FIFTH_PASSPHRASE = 'bramble sextant ivory gully 23 mandolin'
const SIXTH_PASSPHRASE = 'copper lagoon thistle orbit 85 ferret'
const SECOND_RECOVERY_WORD = 'saffron anvil turret meadow 71 gondola'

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

/** Dashboard → Past Spending, by the address's hash alone: a plan not saved yet stays open. */
async function toPastSpending(page: Page): Promise<void> {
  await page.evaluate(() => { location.hash = '#/dashboard/past-spending' })
  await expect(page.getByRole('heading', { level: 1, name: copy.shellPagePastSpending })).toBeVisible({ timeout: 30_000 })
}

/** Type what last month cost; its name in the list ("2026-11"). */
async function typeThePastMonth(page: Page): Promise<string> {
  await toPastSpending(page)
  const row = page.locator('[data-past-month]').nth(1)
  await row.getByRole('button').click()
  const drawer = page.getByRole('dialog')
  await drawer.locator('[data-past-add]').click()
  await drawer.getByRole('textbox', { name: copy.pastSpendNameLabel, exact: true }).fill('Lawn care')
  await drawer.getByRole('textbox', { name: copy.pastSpendAmountLabel, exact: true }).fill('1234')
  await drawer.getByRole('button', { name: copy.profileDrawerSave, exact: true }).click()
  await expect(drawer).toHaveCount(0)
  await expect(row).toContainText('$1,234')
  return (await row.getAttribute('data-past-month'))!
}

/** What that month cost came back with the plan. */
async function expectThePastMonth(page: Page, month: string): Promise<void> {
  await toPastSpending(page)
  await expect(page.locator(`[data-past-month="${month}"]`), 'the past month is not in the opened plan').toContainText('$1,234')
}

/** The set-a-new-passphrase step that ends both the recovery and the restore. */
async function setNewPassphrase(page: Page, passphrase: string): Promise<void> {
  await expect(page.getByRole('heading', { name: copy.recoverNewPassHeading }), 'the new-passphrase step never came').toBeVisible({ timeout: 60_000 })
  await page.getByLabel(copy.passphraseLabel, { exact: true }).fill(passphrase)
  await page.getByLabel(copy.passphraseConfirmLabel, { exact: true }).fill(passphrase)
  await page.getByRole('button', { name: copy.recoverNewPassButton, exact: true }).click()
}

/** The restore's own steps, from its first screen: the backup file, the recovery word, and a new passphrase. */
async function giveTheBackup(page: Page, backupFile: string, passphrase: string, word = RECOVERY_WORD): Promise<void> {
  await expect(page.getByRole('heading', { name: copy.restoreHeading })).toBeVisible()
  await page.getByLabel(copy.restoreFileLabel, { exact: true }).setInputFiles(backupFile)
  await page.getByRole('button', { name: copy.flowNext, exact: true }).click()
  await page.getByLabel(copy.recoverPassphraseLabel, { exact: true }).fill(word)
  await page.getByRole('button', { name: copy.flowNext, exact: true }).click()
  await setNewPassphrase(page, passphrase)
}

/** Flip one byte of the saved plan on the disk. The three records keep their shape, so the unlock card still comes up. */
async function damageTheSavedPlan(page: Page): Promise<void> {
  await page.evaluate(
    ([dbName, storeName]) =>
      new Promise<void>((resolve, reject) => {
        const opening = indexedDB.open(dbName)
        opening.onerror = () => reject(opening.error)
        opening.onsuccess = () => {
          const db = opening.result
          const tx = db.transaction(storeName, 'readwrite')
          const store = tx.objectStore(storeName)
          const reading = store.get('model')
          reading.onsuccess = () => {
            const model = reading.result as { iv: Uint8Array; ciphertext: Uint8Array }
            model.ciphertext[0] = model.ciphertext[0]! ^ 0xff
            store.put(model, 'model')
          }
          tx.oncomplete = () => {
            db.close()
            resolve()
          }
          tx.onabort = () => reject(tx.error ?? new Error('the saved plan could not be damaged'))
        }
      }),
    [VAULT_DB_NAME, VAULT_STORE_NAME] as const,
  )
}

/** Lose one record of the saved plan from the disk. The others stay whole. */
async function removeRecord(page: Page, key: 'passphraseWrap' | 'recoveryWrap'): Promise<void> {
  await page.evaluate(
    ([dbName, storeName, record]) =>
      new Promise<void>((resolve, reject) => {
        const opening = indexedDB.open(dbName)
        opening.onerror = () => reject(opening.error)
        opening.onsuccess = () => {
          const db = opening.result
          const tx = db.transaction(storeName, 'readwrite')
          tx.objectStore(storeName).delete(record)
          tx.oncomplete = () => {
            db.close()
            resolve()
          }
          tx.onabort = () => reject(tx.error ?? new Error('the record could not be removed'))
        }
      }),
    [VAULT_DB_NAME, VAULT_STORE_NAME, key] as const,
  )
  expect(await storedKeys(page), '[non-vacuity] the record is still there').not.toContain(key)
}

/** Wipe the saved plan from this browser, as a cleared or new device has none, and come back to the cold start. */
async function wipeThisBrowser(page: Page, context: BrowserContext): Promise<void> {
  await page.goto('about:blank')
  const cdp = await context.newCDPSession(page)
  await cdp.send('Storage.clearDataForOrigin', { origin: new URL(test.info().project.use.baseURL ?? '').origin, storageTypes: 'indexeddb' })
  await page.goto('/')
  await expect(page.getByRole('button', { name: copy.coldStartBegin }), '[non-vacuity] the wipe left a saved plan behind').toBeVisible({ timeout: 30_000 })
}

/** The names of the records stored in this browser, sorted. */
async function storedKeys(page: Page): Promise<string[]> {
  return page.evaluate(
    ([dbName, storeName]) =>
      new Promise<string[]>((resolve, reject) => {
        const opening = indexedDB.open(dbName)
        opening.onerror = () => reject(opening.error)
        opening.onsuccess = () => {
          const db = opening.result
          const reading = db.transaction(storeName).objectStore(storeName).getAllKeys()
          reading.onsuccess = () => {
            db.close()
            resolve(reading.result.map(String).sort())
          }
          reading.onerror = () => reject(reading.error)
        }
      }),
    [VAULT_DB_NAME, VAULT_STORE_NAME] as const,
  )
}

test('a saved plan comes back on screen by the passphrase, by the recovery word, by the backup file over a damaged plan and on a wiped device, and by the one credential that is left when the other’s record is lost; and a damaged one with no backup is deleted only after the ask', async ({ page, context }) => {
  test.setTimeout(480_000)

  // A built copy has no dev door: a `?vault=` or `?seed=` link plants nothing, so the page is the plain cold start (U24).
  await page.goto('/?vault=yearrec&seed=surplus')
  await expect(page.getByRole('button', { name: copy.coldStartBegin }), 'a dev link did something on a built copy').toBeVisible({ timeout: 30_000 })
  await expect(page.getByRole('heading', { name: copy.unlockHeading }), 'a dev link planted a saved plan on a built copy').toHaveCount(0)

  // A plan, complete, on its home.
  await driveIntakeToResult(page)
  await expect(home(page)).toBeVisible({ timeout: 120_000 })
  const month = await typeThePastMonth(page)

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

  // A backup taken from an open plan whose saved copy has just gone bad: the file must hold the plan on the screen, never
  // the bad copy. Leg 4 proves it on a device that holds nothing else.
  await damageTheSavedPlan(page)
  await page.getByRole('button', { name: new RegExp(`^${copy.lockMenuLabel}`) }).click()
  await page.getByRole('menuitem', { name: copy.backupDoorCta, exact: true }).click()
  await expect(page.getByRole('heading', { name: copy.exportHeading, exact: true }), 'the backup step never opened').toBeVisible({ timeout: 30_000 })
  const [laterDownload] = await Promise.all([page.waitForEvent('download'), page.getByRole('link', { name: copy.exportDownload, exact: true }).click()])
  const laterBackupFile = await laterDownload.path()
  expect(laterBackupFile, 'the later backup never arrived as a file').toBeTruthy()
  await expect(page.locator('[data-export-confirm]')).toHaveText(copy.exportDownloaded)
  await page.getByRole('button', { name: copy.exportFinish, exact: true }).click()
  await expect(home(page), 'the backup step never went back to the home').toBeVisible({ timeout: 30_000 })

  // 3. The backup file, over a saved plan that went bad on the disk: the right passphrase proves it, the unlock card
  //    offers the restore, and the restore asks once before it replaces the plan.
  await damageTheSavedPlan(page)
  await page.goto('/')
  await unlockWith(page, SECOND_PASSPHRASE)
  await expect(page.getByRole('alert').filter({ hasText: copy.unlockDataDamaged }), 'the damaged plan was not named as damaged').toBeVisible({ timeout: 30_000 })
  await page.getByRole('button', { name: copy.coldStartRestoreAction, exact: true }).click()
  await giveTheBackup(page, backupFile, THIRD_PASSPHRASE)
  const ask = page.getByRole('alertdialog', { name: copy.restoreReplaceAsk })
  await expect(ask, 'the plan was replaced without the ask').toBeVisible({ timeout: 30_000 })
  await ask.getByRole('button', { name: copy.restoreReplaceYes, exact: true }).click()
  await reachHome(page)
  await expectThePlan(page)
  await expectThePastMonth(page, month)

  // The replaced plan is on the disk: a reload opens it with the passphrase set at the restore.
  await page.goto('/')
  await unlockWith(page, THIRD_PASSPHRASE)
  await reachHome(page)

  // 4. The backup file, on a device that has lost everything: the saved plan is wiped from this browser (as a cleared
  //    or new device has none), and the cold start's restore brings it back from the file and the recovery word.
  await wipeThisBrowser(page, context)
  await page.getByRole('button', { name: copy.coldStartRestoreAction, exact: true }).click()
  await giveTheBackup(page, laterBackupFile, FOURTH_PASSPHRASE)
  await reachHome(page)
  await expectThePlan(page)
  await expectThePastMonth(page, month)

  // The restored plan is saved on this device again: a reload asks for the passphrase set at the restore.
  await page.goto('/')
  await unlockWith(page, FOURTH_PASSPHRASE)
  await reachHome(page)
  await expectThePlan(page)

  // 5. The record the passphrase opens is lost, and the plan is whole: the page asks for the recovery word at once, and a
  //    new passphrase is set before the plan opens.
  await removeRecord(page, 'passphraseWrap')
  await page.goto('/')
  await expect(page.getByText(copy.recoverLostPassphraseIntro), 'the recovery word was not asked for').toBeVisible({ timeout: 30_000 })
  await page.getByLabel(copy.recoverPassphraseLabel, { exact: true }).fill(RECOVERY_WORD)
  await page.getByRole('button', { name: copy.recoverButton, exact: true }).click()
  await setNewPassphrase(page, FIFTH_PASSPHRASE)
  await reachHome(page)
  await expectThePlan(page)

  // 6. The record the recovery word opens is lost: the passphrase opens the plan, and before it shows, a recovery word is set
  //    again (another one here) and a new backup is saved.
  await removeRecord(page, 'recoveryWrap')
  await page.goto('/')
  await expect(page.getByText(copy.unlockLostRecoveryIntro), 'the card never said the recovery word is lost here').toBeVisible({ timeout: 30_000 })
  await unlockWith(page, FIFTH_PASSPHRASE)
  await expect(page.getByRole('heading', { name: copy.resetRecoveryHeading }), 'the plan opened with no recovery word').toBeVisible({ timeout: 60_000 })
  await page.getByLabel(copy.recoveryLabel, { exact: true }).fill(SECOND_RECOVERY_WORD)
  await page.getByLabel(copy.recoveryConfirmLabel, { exact: true }).fill(SECOND_RECOVERY_WORD)
  await page.getByRole('button', { name: copy.resetRecoveryButton, exact: true }).click()
  await expect(page.getByRole('heading', { name: copy.exportHeading, exact: true }), 'the new word never reached the backup step').toBeVisible({ timeout: 60_000 })
  const [newWordDownload] = await Promise.all([page.waitForEvent('download'), page.getByRole('link', { name: copy.exportDownload, exact: true }).click()])
  const newWordBackupFile = await newWordDownload.path()
  expect(newWordBackupFile, 'the new backup never arrived as a file').toBeTruthy()
  await expect(page.locator('[data-export-confirm]')).toHaveText(copy.exportDownloaded)
  await page.getByRole('button', { name: copy.exportFinish, exact: true }).click()
  await reachHome(page)
  await expectThePlan(page)

  // 7. That backup opens with the new word, on a device that holds nothing else.
  await wipeThisBrowser(page, context)
  await page.getByRole('button', { name: copy.coldStartRestoreAction, exact: true }).click()
  await giveTheBackup(page, newWordBackupFile, SIXTH_PASSPHRASE, SECOND_RECOVERY_WORD)
  await reachHome(page)
  await expectThePlan(page)

  // 8. A plan nothing can read, and no backup to hand: the unlock card offers a new plan, and the ask stands before the
  //    delete. Kept, every record is still there; deleted, none is, and the cold start is back.
  await damageTheSavedPlan(page)
  await page.goto('/')
  const newPlanAsk = page.getByRole('alertdialog', { name: copy.startNewAsk })
  const openTheAsk = async (): Promise<void> => {
    await unlockWith(page, SIXTH_PASSPHRASE)
    await expect(page.getByRole('alert').filter({ hasText: copy.unlockDataDamaged }), 'the damaged plan was not named as damaged').toBeVisible({ timeout: 30_000 })
    await page.getByRole('button', { name: copy.coldStartBegin, exact: true }).click()
    await expect(newPlanAsk, 'the plan was deleted without the ask').toBeVisible({ timeout: 30_000 })
  }
  await openTheAsk()
  await newPlanAsk.getByRole('button', { name: copy.startNewNo, exact: true }).click()
  await expect(page.getByRole('heading', { name: copy.unlockHeading }), 'keeping the plan did not go back to the unlock card').toBeVisible({ timeout: 30_000 })
  expect(await storedKeys(page), 'keeping the plan lost a record').toEqual(expect.arrayContaining(['model', 'passphraseWrap', 'recoveryWrap']))
  await openTheAsk()
  await newPlanAsk.getByRole('button', { name: copy.startNewYes, exact: true }).click()
  await expect(page.getByRole('heading', { level: 1, name: copy.coldStartQuestion }), 'the delete never reached the cold start').toBeVisible({ timeout: 30_000 })
  expect(await storedKeys(page), 'the delete left something behind').toEqual([])
})
