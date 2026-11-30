// 1. Stuur het Cloudflare-adres (bolwijzer-site.pages.dev) en www door naar bolwijzer.nl,
//    zodat Google maar één versie van de site indexeert. Previews blijven werken.
// 2. Bots die zoeken naar geheime bestanden (.env, .git, wp-admin, .php) krijgen direct
//    een kale 404, zonder dat de site een pagina hoeft te laden.
const SCAN = /^\/(?!\.well-known\/)\.|\.(php|env|ini|sql|bak|log|ya?ml)$|^\/(wp-|wordpress|phpmyadmin|cgi-bin|vendor\/|xmlrpc)/i;

export async function onRequest(context) {
  const url = new URL(context.request.url);
  if (url.hostname === 'bolwijzer-site.pages.dev' || url.hostname === 'www.bolwijzer.nl') {
    url.hostname = 'bolwijzer.nl';
    url.protocol = 'https:';
    url.port = '';
    return Response.redirect(url.toString(), 301);
  }
  if (SCAN.test(url.pathname)) {
    return new Response('Not found', {
      status: 404,
      headers: { 'content-type': 'text/plain', 'cache-control': 'public, max-age=86400', 'x-robots-tag': 'noindex' }
    });
  }
  return context.next();
}
