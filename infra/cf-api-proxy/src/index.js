// Free Render origin (Railway trial ended). Redeploy this worker after changing.
const ORIGIN = 'https://wonderrank-api.onrender.com';

const PRIVACY_HTML = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>WonderRank Privacy Policy</title>
  <style>
    body { font-family: system-ui, sans-serif; max-width: 720px; margin: 40px auto; padding: 0 20px; color: #1a3a34; line-height: 1.55; }
    h1 { font-size: 1.6rem; }
    h2 { font-size: 1.1rem; margin-top: 1.6rem; }
    p, li { color: #334; }
  </style>
</head>
<body>
  <h1>WonderRank Privacy Policy</h1>
  <p>Last updated: 23 September 2026</p>
  <p>WonderRank (“we”, “the app”) is an aptitude practice app for Maths, English, and Reasoning. This page explains what data we collect and how we use it.</p>
  <h2>Data we collect</h2>
  <ul>
    <li><strong>Account:</strong> email and optional display name if you sign in with email; or a device ID if you play as guest.</li>
    <li><strong>Progress:</strong> practice answers, scores, coins, XP, ranks, bookmarks, and session history so your progress can sync.</li>
    <li><strong>Technical:</strong> app version and basic device/network info needed to keep the service working and secure.</li>
  </ul>
  <h2>How we use it</h2>
  <p>We use this data only to run WonderRank: log you in, save progress, show practice questions, rewards, and compete features. We do not sell your personal data. We do not show third-party ads in the app today.</p>
  <h2>Where it is stored</h2>
  <p>Data is stored on our cloud servers (currently hosted with Railway and delivered via Cloudflare). Access is limited to operating and securing the service.</p>
  <h2>Guest vs email</h2>
  <p>Guest progress stays tied to that device. Email sign-in lets you keep progress if you use the same email on another phone.</p>
  <h2>Your choices</h2>
  <p>You can stop using the app at any time. To ask for deletion of an account or stored progress, email us from the address you used to sign in.</p>
  <h2>Children</h2>
  <p>WonderRank is meant for exam preparation. If you are under the age required to have a Google account in your country, use the app only with a parent or guardian.</p>
  <h2>Contact</h2>
  <p>Questions about this policy: use the email on our Google Play listing for WonderRank.</p>
</body>
</html>`;

export default {
  async fetch(request) {
    const incoming = new URL(request.url);

    if (incoming.pathname === '/privacy' || incoming.pathname === '/v1/privacy') {
      return new Response(PRIVACY_HTML, {
        headers: {
          'content-type': 'text/html; charset=utf-8',
          'cache-control': 'public, max-age=3600',
        },
      });
    }

    const target = new URL(incoming.pathname + incoming.search, ORIGIN);

    if (request.method === 'OPTIONS') {
      return new Response(null, {
        status: 204,
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Headers': 'Authorization, Content-Type, Accept',
          'Access-Control-Allow-Methods': 'GET,POST,PUT,PATCH,DELETE,OPTIONS',
        },
      });
    }

    const headers = new Headers(request.headers);
    headers.set('Host', new URL(ORIGIN).host);

    const init = {
      method: request.method,
      headers,
      redirect: 'manual',
    };
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      init.body = request.body;
      init.duplex = 'half';
    }

    const upstream = await fetch(target, init);
    const outHeaders = new Headers(upstream.headers);
    outHeaders.set('Access-Control-Allow-Origin', '*');
    outHeaders.set('Access-Control-Allow-Headers', 'Authorization, Content-Type, Accept');
    outHeaders.set('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,DELETE,OPTIONS');

    return new Response(upstream.body, {
      status: upstream.status,
      statusText: upstream.statusText,
      headers: outHeaders,
    });
  },
};
