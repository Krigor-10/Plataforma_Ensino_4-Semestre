import "@testing-library/jest-dom/vitest";

// jsdom nao implementa ResizeObserver - stub minimo global pra qualquer
// componente/hook que precise dele nos testes (ex.
// useIndicadorRolagemHorizontal.js).
if (typeof globalThis.ResizeObserver === "undefined") {
  globalThis.ResizeObserver = class ResizeObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
}

// jsdom tambem nao implementa IntersectionObserver - usado pelo whileInView do
// framer-motion (secoes da Home publica que aparecem ao rolar). Stub minimo.
if (typeof globalThis.IntersectionObserver === "undefined") {
  globalThis.IntersectionObserver = class IntersectionObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
    takeRecords() {
      return [];
    }
  };
}
