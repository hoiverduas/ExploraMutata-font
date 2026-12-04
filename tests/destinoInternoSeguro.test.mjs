import { test } from 'node:test';
import assert from 'node:assert/strict';
import { destinoInternoSeguro } from '../src/auth/destinoInternoSeguro.ts';

test('conserva destinos internos de turistas y operadores', () => {
  for (const ruta of ['/operador/solicitud','/mi-viaje','/reservas/abc','/destinos/rio?fecha=2026-12-03#detalle'])
    assert.equal(destinoInternoSeguro(ruta), ruta);
});
test('rechaza destinos externos, controles, codificación ambigua y bucles de acceso', () => {
  for (const ruta of [null,'','https://example.invalid','//example.invalid','/\\example.invalid','/%5cexample.invalid','/%2fexample.invalid','/%252fexample.invalid','/\t/example.invalid','/%09/example.invalid','/ingresar?continuar=/mi-viaje','/registro/','/x/../ingresar','/'+'x'.repeat(2048)])
    assert.equal(destinoInternoSeguro(ruta), null, String(ruta));
});
