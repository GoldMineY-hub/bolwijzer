// Stuur het Cloudflare-adres (bolwijzer-site.pages.dev) door naar bolwijzer.nl,
// zodat Google maar één versie van de site indexeert. Previews blijven werken.
export async function onRequest(context) {
  const url = new URL(context.request.url);
  if (url.hostname === 'bolwijzer-site.pages.dev' || url.hostname === 'www.bolwijzer.nl') {
    url.hostname = 'bolwijzer.nl';
    url.protocol = 'https:';
    url.port = '';
    return Response.redirect(url.toString(), 301);
  }
  return context.next();
}
