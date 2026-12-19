/**
 * The app's ONE setup keeper (`src/store/setupDraft.ts`), over the vault session's one database. The session is imported on
 * first use, so the crypto graph stays out of the chunks that read this.
 */
import { createSetupKeeper } from '@store/setupDraft'

export const setupKeeper = createSetupKeeper(async () => (await import('./vaultSession')).getVaultDb())
