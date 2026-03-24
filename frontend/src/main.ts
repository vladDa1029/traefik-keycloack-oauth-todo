import "./style.css";

const app = document.querySelector<HTMLDivElement>("#app");

if (!app) {
  throw new Error("Application root was not found");
}

app.innerHTML = `
  <main class="layout">
    <section class="hero">
      <p class="eyebrow">Starter Kit</p>
      <h1>Traefik + Keycloak + OAuth2 Proxy</h1>
      <p class="lead">
        A minimal frontend shell for the gateway-first stack. The public UI is open,
        while protected routes can later be moved behind Traefik ForwardAuth.
      </p>
    </section>

    <section class="grid">
      <article class="card">
        <h2>Public entrypoints</h2>
        <ul>
          <li><a href="/">Frontend</a></li>
          <li><a href="/api/health">Backend health</a></li>
          <li><a href="/api/docs">Backend docs</a></li>
          <li><a href="/keycloak">Keycloak</a></li>
        </ul>
      </article>

      <article class="card">
        <h2>Auth profile</h2>
        <p>
          After the Keycloak realm and client are created, start the optional auth profile
          and bind selected routers to the <code>secure-chain@file</code> middleware.
        </p>
      </article>

      <article class="card">
        <h2>Current direction</h2>
        <p>
          Traefik remains the single external entrypoint. Backend authorization still stays
          in the API, while coarse request gating can live at the gateway layer.
        </p>
      </article>
    </section>
  </main>
`;
