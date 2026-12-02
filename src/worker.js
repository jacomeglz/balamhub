/**
 * Balam Hub — Worker de balamhub.com
 *
 * - Sirve la landing estática de /public.
 * - balamhub.com/python/*  -> Python Hyper Cheat Sheet (otro Worker, vía service binding PHCS).
 * - python.balamhub.com/*  -> 301 a balamhub.com/python/*
 * - www.balamhub.com/*     -> 301 a balamhub.com/*
 *
 * Los datos del responsable del aviso de privacidad (nombre, domicilio, correo) NO viven en el repo:
 * se capturan como variables del Worker en Cloudflare (RESPONSABLE_NOMBRE, RESPONSABLE_DOMICILIO,
 * RESPONSABLE_CORREO) y se insertan al servir cualquier HTML con elementos data-resp="...".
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

      if (env.PHCS) return conResponsable(await env.PHCS.fetch(upstream), env);
      if (env.PHCS_ORIGIN) {
        // Respaldo temporal: proxy a una URL pública (p. ej. el deploy de Vercel) mientras se migra.
        const origin = new URL(env.PHCS_ORIGIN);
        target.protocol = origin.protocol;
        target.host = origin.host;
        return conResponsable(await fetch(new Request(target, request)), env);
      }
      return new Response('Python Hyper Cheat Sheet no está conectada todavía.', { status: 503 });
    }

    return conResponsable(await env.ASSETS.fetch(request), env);
  },
};

const PENDIENTE = '[pendiente]';

/** Rellena los data-resp="nombre|domicilio|correo" del HTML con las variables del Worker. */
function conResponsable(response, env) {
  const tipo = response.headers.get('content-type') || '';
  if (!tipo.includes('text/html')) return response;
  const valor = (k) => (env[`RESPONSABLE_${k.toUpperCase()}`] || '').trim() || PENDIENTE;
  return new HTMLRewriter()
    .on('[data-resp]', {
      element(el) {
        const campo = el.getAttribute('data-resp');
        if (!['nombre', 'domicilio', 'correo'].includes(campo)) return;
        const v = valor(campo);
        el.setInnerContent(v); // texto plano: se escapa solo
        if (campo === 'correo' && el.tagName === 'a' && v !== PENDIENTE) el.setAttribute('href', `mailto:${v}`);
        el.removeAttribute('data-resp');
      },
    })
    .transform(response);
}
