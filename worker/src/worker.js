/**
 * KBC UI/UX — HTTP Basic Auth gate in front of GitHub Pages.
 *
 * Deployed as a Cloudflare Worker on a route covering the custom domain. The
 * DNS record for that hostname must be **Proxied (orange cloud)** or the route
 * never fires.
 *
 * Why `fetch(request)` is safe here: Cloudflare's routing docs state that
 * "Routes cannot be the target of a same-zone fetch() call" — a subrequest to a
 * URL matching this Worker's own route goes to the origin (GitHub Pages)
 * instead of re-invoking the Worker. No loop.
 *
 * WHAT THIS IS: a "keep it off Google and off casual visitors" gate.
 * WHAT THIS IS NOT: real access control. One shared credential will be shared
 * beyond your class. The progressive content lock in the site build is what
 * actually protects unreleased lectures — and it holds regardless of this gate.
 */

const REALM = 'Kathmandu Bernhardt College — BCA UI/UX';

export default {
	async fetch(request, env) {
		const header = request.headers.get('Authorization') || '';
		if (!header.startsWith('Basic ')) return challenge();

		let decoded;
		try {
			decoded = atob(header.slice(6));
		} catch {
			return challenge();
		}

		const separator = decoded.indexOf(':');
		if (separator < 0) return challenge();

		const user = decoded.slice(0, separator);
		const pass = decoded.slice(separator + 1);

		const [okUser, okPass] = await Promise.all([
			safeEqual(user, env.KBC_USER),
			safeEqual(pass, env.KBC_PASS),
		]);
		if (!okUser || !okPass) return challenge();

		// Same-zone route → this reaches GitHub Pages, not this Worker again.
		const upstream = await fetch(request);
		const response = new Response(upstream.body, upstream);

		response.headers.set('Cache-Control', 'private, no-store');
		response.headers.set('X-Robots-Tag', 'noindex, nofollow');
		response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
		response.headers.set('X-Content-Type-Options', 'nosniff');

		return response;
	},
};

function challenge() {
	return new Response('Kathmandu Bernhardt College — BCA UI/UX students only.', {
		status: 401,
		headers: {
			'WWW-Authenticate': `Basic realm="${REALM}", charset="UTF-8"`,
			'Content-Type': 'text/plain; charset=utf-8',
			'Cache-Control': 'no-store',
		},
	});
}

/**
 * Constant-time comparison.
 *
 * Both sides are hashed first so the buffers are always the same length —
 * `crypto.subtle.timingSafeEqual` throws on length mismatch, and comparing raw
 * inputs would leak the password length through that error path.
 *
 * Use an ASCII-only password: `atob` decodes latin1, so non-ASCII characters
 * will not round-trip correctly.
 */
async function safeEqual(a, b) {
	const encoder = new TextEncoder();
	const [hashA, hashB] = await Promise.all([
		crypto.subtle.digest('SHA-256', encoder.encode(a ?? '')),
		crypto.subtle.digest('SHA-256', encoder.encode(b ?? '')),
	]);
	return crypto.subtle.timingSafeEqual(new Uint8Array(hashA), new Uint8Array(hashB));
}
