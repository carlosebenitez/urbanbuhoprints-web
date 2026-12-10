const GITHUB_AUTHORIZE =
  'https://github.com/login/oauth/authorize';

const GITHUB_ACCESS_TOKEN =
  'https://github.com/login/oauth/access_token';

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    const clientId = env.GITHUB_CLIENT_ID;
    const clientSecret = env.GITHUB_CLIENT_SECRET;
    const allowedOrigin = env.ALLOWED_ORIGIN;

    if (!clientId || !clientSecret || !allowedOrigin) {
      return new Response(
        'Faltan variables GITHUB_CLIENT_ID, GITHUB_CLIENT_SECRET o ALLOWED_ORIGIN.',
        { status: 500 },
      );
    }

    if (url.pathname === '/auth' && request.method === 'GET') {
      const state = crypto.randomUUID();
      const callback = `${url.origin}/callback`;

      const authorize = new URL(GITHUB_AUTHORIZE);
      authorize.searchParams.set('client_id', clientId);
      authorize.searchParams.set('redirect_uri', callback);
      authorize.searchParams.set('scope', 'public_repo');
      authorize.searchParams.set('state', state);

      const html = `<!doctype html>
<html lang="es">
  <head>
    <meta charset="utf-8">
    <title>Autorizando…</title>
  </head>
  <body>
    <p>Conectando con GitHub…</p>
    <script>
      const githubUrl = ${JSON.stringify(authorize.toString())};
      const workerOrigin = ${JSON.stringify(url.origin)};
      const allowedOrigin = ${JSON.stringify(allowedOrigin)};
      let handshakeReceived = false;

      window.addEventListener('message', (event) => {
        if (
          event.origin === allowedOrigin &&
          event.data === 'authorizing:github'
        ) {
          handshakeReceived = true;
          window.location.replace(githubUrl);
        }
      });

      const sendHandshake = () => {
        if (!handshakeReceived && window.opener) {
          window.opener.postMessage('authorizing:github', allowedOrigin);
        }
      };

      sendHandshake();
      const handshakeTimer = setInterval(sendHandshake, 250);
      setTimeout(() => clearInterval(handshakeTimer), 10000);
    </script>
  </body>
</html>`;

      return new Response(html, {
        headers: {
          'Content-Type': 'text/html; charset=UTF-8',
        },
      });
    }

    if (url.pathname === '/callback' && request.method === 'GET') {
      const code = url.searchParams.get('code');
      const callback = `${url.origin}/callback`;

      if (!code) {
        return new Response(
          'Falta el código de GitHub.',
          { status: 400 },
        );
      }

      let token;
      let tokenStatus = 0;

      try {
        const tokenResponse = await fetch(
          GITHUB_ACCESS_TOKEN,
          {
            method: 'POST',
          headers: {
            Accept: 'application/json',
            'Content-Type': 'application/x-www-form-urlencoded',
            'User-Agent': 'urban-buho-admin-auth',
          },
          body: new URLSearchParams({
            client_id: clientId,
            client_secret: clientSecret,
            code,
            redirect_uri: callback,
          }).toString(),
          },
        );

        tokenStatus = tokenResponse.status;
        const tokenText = await tokenResponse.text();
        try {
          token = JSON.parse(tokenText);
        } catch {
          return new Response(
            `Respuesta no JSON de GitHub (HTTP ${tokenResponse.status}): ${tokenText.slice(0, 500)}`,
            { status: 502 },
          );
        }
      } catch (error) {
        return new Response(
          `Error al comunicarse con GitHub: ${error instanceof Error ? error.message : 'respuesta inválida'}`,
          { status: 502 },
        );
      }

      if (!token.access_token) {
        return new Response(
          `No fue posible autenticar con GitHub (HTTP ${
            tokenStatus
          }): ${JSON.stringify(token).slice(0, 500)}`,
          { status: 401 },
        );
      }

      const message =
        `authorization:github:success:${JSON.stringify({
          token: token.access_token,
          provider: 'github',
        })}`;

      const html = `<!doctype html>
<html lang="es">
  <head>
    <meta charset="utf-8">
    <title>Autorización completada</title>
  </head>
  <body>
    <p>Autorización completada. Esta ventana se cerrará.</p>
    <script>
      window.opener.postMessage(
        ${JSON.stringify(message)},
        ${JSON.stringify(allowedOrigin)}
      );
      window.close();
    </script>
  </body>
</html>`;

      return new Response(html, {
        headers: {
          'Content-Type': 'text/html; charset=UTF-8',
        },
      });
    }

    return new Response('Not found', { status: 404 });
  },
};
