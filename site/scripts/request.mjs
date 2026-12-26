/** Statuses that mean "not now": a burst refused, or a server in trouble. */
const TRANSIENT = new Set([408, 429, 500, 502, 503, 504]);
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** `fetch` that throws on a refusal, with `retries` more attempts, further apart each time. */
export async function request(url, { as = 'json', timeout = 15_000, retries = 0, wait = pause, ...options } = {}) {
  for (let attempt = 0; ; attempt += 1) {
    let delay = 1000 * 3 ** attempt;
    let failure;
    try {
      const response = await fetch(url, {
        ...options,
        headers: { 'user-agent': 'awesome-mantine-site', ...options.headers },
        signal: AbortSignal.timeout(timeout),
      });
      if (response.ok) {
        const body = as === 'buffer' ? Buffer.from(await response.arrayBuffer()) : await response[as]();
        return { body, url: response.url };
      }
      // GitHub refuses a burst with a 403 that says when to come back.
      const transient = TRANSIENT.has(response.status) || (response.status === 403 && response.headers.has('retry-after'));
      failure = Object.assign(new Error(`${response.status} ${String(url).split('?')[0]}`), { status: response.status, transient });
      delay = Math.max(delay, Math.min(Number(response.headers.get('retry-after')) || 0, 30) * 1000);
    } catch (error) {
      failure = error;
    }
    if (attempt >= retries || (failure.status && !failure.transient)) {
      throw failure;
    }
    await wait(delay);
  }
}

/**
 * Stops the build when too little was read: the page would go out with most of its numbers gone.
 * What no longer exists is an answer, not a refusal: leave it out of `expected`.
 */
export function requireMost(what, read, expected, share = 0.9) {
  if (read < expected * share) {
    throw new Error(`${what}: only ${read} of ${expected} could be read, keeping the published site`);
  }
}
