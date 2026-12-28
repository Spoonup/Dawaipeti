/** Runs `work` until it succeeds; after each failure waits for the user, through `tell`, to ask again. */
export async function untilDone(work: () => Promise<unknown>, tell: () => Promise<void>) {
  for (;;) {
    try {
      await work();
      return;
    } catch {
      await tell();
    }
  }
}
