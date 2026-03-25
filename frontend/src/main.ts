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
        <h2>Entry points</h2>
        <ul>
          <li><a href="http://app.localhost/">App</a></li>
          <li><a href="http://api.localhost/health">API health</a></li>
          <li><a href="http://api.localhost/docs">API docs</a></li>
          <li><a href="http://sso.localhost/admin/">Keycloak admin</a></li>
        </ul>
      </article>

      <article class="card">
        <h2>Host-based routing</h2>
        <p>
          Each public surface now has its own hostname. This avoids path-prefix edge cases
          in Keycloak and makes Traefik rules easier to reason about.
        </p>
      </article>

      <article class="card">
        <h2>Current direction</h2>
        <p>
          Traefik remains the single external entrypoint. Backend authorization still stays
          in the API, while SSO and coarse request gating stay on dedicated auth hosts.
        </p>
      </article>
    </section>
  </main>
`;
