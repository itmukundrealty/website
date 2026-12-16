// Inline on mobile landing pages. Keep links native while the hero paints.
(() => {
  const loading = new AbortController();
  const options = { signal: loading.signal, passive: true };
  let pending;
  function activate() {
    if (loading.signal.aborted) return;
    loading.abort();
    clearTimeout(fallback);
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", loadChunks, { once: true });
    } else {
      loadChunks();
    }
  }

  function loadChunks() {
    for (const slot of document.querySelectorAll("script[data-next-chunk]")) {
      const src = slot.dataset.nextChunk;
      if (!/^\/_next\/static\/chunks\/[\w.~-]+\.js$/.test(src)) continue;
      const script = document.createElement("script");
      script.async = true;
      if (slot.nonce) script.nonce = slot.nonce;
      if (slot.integrity) script.integrity = slot.integrity;
      if (slot.crossOrigin) script.crossOrigin = slot.crossOrigin;
      script.src = src;
      slot.replaceWith(script);
    }
  }

  // If the first tap is a React control, replay it once the handlers are ready.
  function onClick(event) {
    const button = event.target.closest?.("button");
    if (!button || button.closest("a, form")) return;
    activate();
    event.preventDefault();
    event.stopImmediatePropagation();
    pending = button;
  }
  window.addEventListener("click", onClick, true);
  // The project filters hydrate inside their own Suspense boundary.
  const projects = location.pathname === "/projects";
  window.addEventListener(projects ? "projects-interactive" : "site-interactive", () => {
    window.removeEventListener("click", onClick, true);
    if (pending?.isConnected) pending.click();
  }, { once: true });
  for (const type of ["pointerdown", "keydown", "scroll"]) {
    window.addEventListener(type, activate, options);
  }
  if (projects) {
    // Let the first project image paint before the interactive map starts.
    window.addEventListener("load", () => requestAnimationFrame(() => requestAnimationFrame(activate)), options);
  }
  window.addEventListener("animationend", event => {
    if (["hero-heading", "project-heading"].includes(event.animationName)) activate();
  }, options);
  const fallback = setTimeout(activate, 1700);
})();
