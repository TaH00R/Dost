/** Firefox has its own words for a page that no extension may read. Dost knows those of Chrome. */
const script = (what) => chrome.scripting.executeScript(what).catch((error) => {
  throw /missing host permission|restricted/i.test(error.message) ? new Error('Cannot access this page.') : error;
});

/** Runs one function of page.js in a tab. Chrome takes the function itself, so this part stays JavaScript. */
export async function inPage(tabId, name, args) {
  const run = async () => {
    const [done] = await script({
      target: { tabId },
      func: async (n, a) => {
        const dost = globalThis.__dost;
        if (!dost) return { missing: true };
        if (n !== 'describe') return { value: await dost[n](...a) };
        try { return { value: dost.describe(...a) }; } catch { return { value: null }; } // The item is gone.
      },
      args: [name, args],
    });
    if (!done?.result) throw new Error('The page changed. Read the page again.');
    return done.result;
  };
  let done = await run();
  if (done.missing) {
    await script({ target: { tabId }, files: ['/extension/page/page.js'] });
    done = await run();
  }
  return done.value;
}
