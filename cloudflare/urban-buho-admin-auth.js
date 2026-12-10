const GITHUB_AUTHORIZE = 'https://github.com/login/oauth/authorize';
const GITHUB_ACCESS_TOKEN = 'https://github.com/login/oauth/access_token';

// Reemplaza estos valores antes del deploy o configúralos como Worker Secrets.
const DEMO_CONFIG = {
  githubClientId: 'REEMPLAZAR_CON_GITHUB_CLIENT_ID',
  githubClientSecret: 'REEMPLAZAR_CON_GITHUB_CLIENT_SECRET',
  allowedOrigin: 'https://urbanbuhoprints.com',
};

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const clientId = env.GITHUB_CLIENT_ID || DEMO_CONFIG.githubClientId;
    const clientSecret = env.GITHUB_CLIENT_SECRET || DEMO_CONFIG.githubClientSecret;
    const origin = env.ALLOWED_ORIGIN || DEMO_CONFIG.allowedOrigin;

    if (url.pathname === '/auth' && request.method === 'GET') {
      const state = crypto.randomUUID();
      const callback = `${url.origin}/callback`;
      const authorize = new URL(GITHUB_AUTHORIZE);
      authorize.searchParams.set('client_id', clientId);
      authorize.searchParams.set('redirect_uri', callback);
      authorize.searchParams.set('scope', 'public_repo');
      authorize.searchParams.set('state', state);
      return Response.redirect(authorize, 302);
    }

    if (url.pathname === '/callback' && request.method === 'GET') {
      const code = url.searchParams.get('code');
      const callback = `${url.origin}/callback`;
      if (!code) return new Response('Falta el código de GitHub.', { status: 400 });

      const tokenResponse = await fetch(GITHUB_ACCESS_TOKEN, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
          'User-Agent': 'urban-buho-admin-auth',
        },
        body: JSON.stringify({
          client_id: clientId,
          client_secret: clientSecret,
          code,
          redirect_uri: callback,
        }),
      });
      const token = await tokenResponse.json();
      if (!token.access_token) {
        return new Response(
          `No fue posible autenticar con GitHub: ${
            token.error_description || token.error || 'respuesta inválida'
          }`,
          { status: 401 },
        );
      }

      const message = `authorization:github:success:${JSON.stringify({
        token: token.access_token,
        provider: 'github',
      })}`;

      const html = `<!doctype html>
<html lang="en">
  <head><meta charset="utf-8"><title>Authorization complete</title></head>
  <body>
    <p>Authorization complete. This window will close.</p>
    <script>
      window.opener.postMessage(${JSON.stringify(message)}, ${JSON.stringify(origin)});
      window.close();
    </script>
  </body>
</html>`;

      return new Response(html, {
        headers: { 'Content-Type': 'text/html; charset=UTF-8' },
      });
    }

    return new Response('Not found', { status: 404 });
  },
};
