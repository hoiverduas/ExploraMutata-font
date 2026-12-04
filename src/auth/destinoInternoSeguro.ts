// Solo destinos internos. No confiar en parámetros de consulta para navegar.
export function destinoInternoSeguro(valor: string | null): string | null {
  if (!valor || valor.length > 2048 || !valor.startsWith('/') || valor.startsWith('//')) return null;
  try {
    const ruta = valor.split(/[?#]/, 1)[0];
    const decodificada = decodeURIComponent(ruta);
    const contieneCaracterInseguro = (texto: string) =>
      [...texto].some(c => c === '\\' || c.charCodeAt(0) <= 32 || c.charCodeAt(0) === 127);
    if (contieneCaracterInseguro(valor) || contieneCaracterInseguro(decodificada)
        || decodificada.startsWith('//') || /%[0-9a-f]{2}/i.test(decodificada)) return null;
    const base = 'https://exploramutata.com';
    const url = new URL(valor, base);
    if (url.origin !== base || url.pathname.startsWith('//')) return null;
    if (['/ingresar','/registro'].includes(url.pathname.replace(/\/+$/, '').toLowerCase())) return null;
    return url.pathname + url.search + url.hash;
  } catch {
    return null;
  }
}
