/**
 * Balam Hub — Worker de balamhub.com
 *
 * - Sirve la landing estática de /public.
 * - balamhub.com/python/*  -> Python Hyper Cheat Sheet (otro Worker, vía service binding PHCS).
 * - python.balamhub.com/*  -> 301 a balamhub.com/python/*
 * - www.balamhub.com/*     -> 301 a balamhub.com/*
 */
const APEX = 'balamhub.com';

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // Subdominios que solo redirigen.
    if (url.hostname === `python.${APEX}`) {
      const rest = url.pathname === '/' ? '' : url.pathname.replace(/^\//, '');
      return Response.redirect(`https://${APEX}/python/${rest}${url.search}`, 301);
    }
    if (url.hostname === `www.${APEX}`) {
      return Response.redirect(`https://${APEX}${url.pathname}${url.search}`, 301);
    }

    // /python -> /python/ (la app de Vite usa base '/python/').
    if (url.pathname === '/python') {
      return Response.redirect(`${url.origin}/python/${url.search}`, 301);
    }

    // /python/* -> PHCS. Se quita el prefijo porque el Worker de PHCS sirve su dist/ en la raíz.
    if (url.pathname.startsWith('/python/')) {
      const target = new URL(request.url);
      target.pathname = url.pathname.slice('/python'.length) || '/';
      const upstream = new Request(target, request);

      if (env.PHCS) return env.PHCS.fetch(upstream);
      if (env.PHCS_ORIGIN) {
        // Respaldo temporal: proxy a una URL pública (p. ej. el deploy de Vercel) mientras se migra.
        const origin = new URL(env.PHCS_ORIGIN);
        target.protocol = origin.protocol;
        target.host = origin.host;
        return fetch(new Request(target, request));
      }
      return new Response('Python Hyper Cheat Sheet no está conectada todavía.', { status: 503 });
    }

    return env.ASSETS.fetch(request);
  },
};
