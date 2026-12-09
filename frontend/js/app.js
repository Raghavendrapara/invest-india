import { CONFIG } from "./config.js";
import { api, usingMock } from "./api/client.js";
import { errorBox } from "./ui.js";
import * as S from "./views/static.js";
import * as I from "./views/interactive.js";

const routes = {
  "": S.home, learn: S.learn, calculator: S.calculator, agents: S.agents, about: S.about,
  sponsor: I.sponsor, ledger: I.ledger, dashboard: I.dashboard, claim: I.claim, pledge: I.pledge,
};

const app = document.getElementById("app");
const nav = document.getElementById("nav");

async function route() {
  const parts = location.hash.replace(/^#\/?/, "").split("/").map(decodeURIComponent);
  const [name, ...params] = parts;
  const view = routes[name] || notFound;
  nav.querySelectorAll("a").forEach(a => a.classList.toggle("active", a.getAttribute("href") === `#/${name}`));
  nav.classList.remove("open");
  document.querySelector(".nav-toggle").setAttribute("aria-expanded", "false");
  try { await view(app, params); } catch (e) { app.innerHTML = errorBox(e); console.error(e); }
  app.focus({ preventScroll: true });
  window.scrollTo(0, 0);
}
function notFound(el) { el.innerHTML = `<h1>Page not found</h1><p><a href="#/">Go home</a></p>`; }

document.getElementById("brand-name").textContent = CONFIG.brand;
document.getElementById("verified").textContent = CONFIG.contentLastVerified;
document.getElementById("repo-link").href = CONFIG.repoUrl;
document.querySelector(".nav-toggle").addEventListener("click", (e) => {
  const open = nav.classList.toggle("open");
  e.currentTarget.setAttribute("aria-expanded", String(open));
});
document.getElementById("reset-btn").addEventListener("click", async () => {
  if (!usingMock) return;
  await api.reset();
  route();
});
window.addEventListener("hashchange", route);
route();
