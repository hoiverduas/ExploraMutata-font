import { IonButton, IonSpinner } from '@ionic/react';
import { useMemo, useRef, useState, useEffect } from 'react';
import { captacionApi } from '../services/captacionApi';
import type { OperadorRnt, Prospecto, ResultadoImportacionRnt } from '../types/captacion';

const normalizar = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().replace(/\s+/g, ' ').toLocaleLowerCase('es-CO');
const clave = (nombre: string, municipio: string) => normalizar(nombre) + '|' + normalizar(municipio);
const limite = 100;

export default function InvestigacionRntPanel({ prospectos, alImportar }: { prospectos: Prospecto[]; alImportar: () => Promise<void> }) {
  const [registros, setRegistros] = useState<OperadorRnt[]>([]);
  const [consultado, setConsultado] = useState(false);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState('');
  const [filtro, setFiltro] = useState('');
  const [categoria, setCategoria] = useState('');
  const [pagina, setPagina] = useState(0);
  const revision = useRef(0);
  const [seleccion, setSeleccion] = useState<string[]>([]);
  const [importando, setImportando] = useState(false);
  const [resultados, setResultados] = useState<ResultadoImportacionRnt[]>([]);

  useEffect(() => () => { revision.current++; }, []);
  const consultar = async (nuevaPagina: number) => {
    const actual = ++revision.current;
    setCargando(true);
    setError('');
    try {
      const datos = await captacionApi.investigarRnt(nuevaPagina, limite);
      if (actual !== revision.current) return;
      setRegistros(datos);
      setSeleccion([]);
      setResultados([]);
      setPagina(nuevaPagina);
      setConsultado(true);
    } catch (err) {
      if (actual === revision.current) {
        setError(err instanceof Error ? err.message : 'No se pudo consultar el Registro Nacional de Turismo.');
      }
    } finally {
      if (actual === revision.current) setCargando(false);
    }
  };

  const grupos = useMemo(() => {
    const mapa = new Map<string, OperadorRnt[]>();
    for (const r of registros) {
      const k = clave(r.nombreNegocio, r.municipio);
      const grupo = mapa.get(k) ?? [];
      grupo.push(r);
      mapa.set(k, grupo);
    }
    return [...mapa.entries()];
  }, [registros]);

  const existentes = useMemo(() => new Set(prospectos.map(p => clave(p.nombreNegocio, p.municipio))), [prospectos]);
  const categorias = useMemo(() => [...new Set(registros.map(r => r.categoriaRnt))].filter(Boolean).sort(), [registros]);
  const visibles = grupos.filter(([, grupo]) => grupo.some(r =>
    (!categoria || r.categoriaRnt === categoria) &&
    (!filtro.trim() || normalizar(r.nombreNegocio + ' ' + r.codigoRnt + ' ' + r.subcategoriaRnt).includes(normalizar(filtro)))
  ));

  const importar = async () => {
    if (!seleccion.length || importando || cargando) return;
    if (!window.confirm(`¿Registrar ${seleccion.length} códigos RNT seleccionados como prospectos sin datos de contacto?`)) return;
    setImportando(true); setError(''); setResultados([]);
    try {
      const respuesta = await captacionApi.importarRnt(seleccion);
      setResultados(respuesta);
      setSeleccion([]);
      await alImportar();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo completar la importación. Actualiza el CRM antes de reintentar.');
      await alImportar();
    } finally { setImportando(false); }
  };
  const alternar = (codigo: string, marcado: boolean) => setSeleccion(prev => marcado ? [...prev, codigo].slice(0, 30) : prev.filter(c => c !== codigo));
  return <section className="gestion-form-panel captacion-admin-panel" aria-label="Investigación de operadores">
    <div className="captacion-rnt-heading">
      <div><span className="eyebrow">FUENTES OFICIALES · MUTATÁ</span><h2>Investigar operadores turísticos</h2><p>Consulta establecimientos activos publicados en el Registro Nacional de Turismo de Colombia.</p></div>
      <IonButton disabled={cargando || importando} onClick={() => { setFiltro(''); setCategoria(''); void consultar(0); }}>{cargando ? 'Consultando…' : 'Investigar operadores'}</IonButton>
    </div>
    <p className="captacion-rnt-nota">Selecciona los registros que deseas importar. No se solicitan ni guardan datos de contacto. El estado publicado no garantiza que el negocio continúe operando.</p>
    {error && <div className="notice-error" role="alert">{error}{consultado ? ' Se conservan los resultados de la última consulta exitosa.' : ''}</div>}
    {cargando && <div className="loading-state" role="status"><IonSpinner/> Consultando el RNT…</div>}
    {consultado && <>
      <div className="captacion-admin-resumen">
        <article><span>Registros RNT en esta página</span><strong>{registros.length}</strong></article>
        <article><span>Nombres comerciales distintos</span><strong>{grupos.length}</strong></article>
        <article><span>Coincidencias con CRM visible</span><strong>{grupos.filter(([k]) => existentes.has(k)).length}</strong></article>
      </div>
      <div className="captacion-rnt-filtros auth-form">
        <label>Buscar negocio o RNT<input value={filtro} onChange={e => setFiltro(e.target.value)} placeholder="Nombre o código RNT"/></label>
        <label>Categoría RNT<select value={categoria} onChange={e => setCategoria(e.target.value)}><option value="">Todas</option>{categorias.map(c => <option key={c} value={c}>{c}</option>)}</select></label>
      </div>
      <p className="captacion-rnt-nota">{visibles.length} resultados visibles. Las coincidencias del CRM se comparan únicamente con la página de prospectos actualmente cargada.</p>
      <div className="captacion-admin-paginacion">
        <IonButton disabled={importando || cargando || !visibles.length} fill="outline" onClick={() => setSeleccion(visibles.filter(([k]) => !existentes.has(k)).map(([, grupo]) => grupo[0].codigoRnt).slice(0, 30))}>Seleccionar visibles (máx. 30)</IonButton>
        <IonButton disabled={importando || cargando || !seleccion.length} fill="outline" onClick={() => setSeleccion([])}>Limpiar</IonButton>
        <IonButton disabled={importando || cargando || !seleccion.length} onClick={() => void importar()}>{importando ? 'Importando…' : 'Importar seleccionados (' + seleccion.length + ')'}</IonButton>
      </div>
      {resultados.length > 0 && <div role="status" className="notice-success">
        {resultados.filter(r => r.resultado === 'IMPORTADO').length} importados · {resultados.filter(r => r.resultado === 'COINCIDENCIA_EXISTENTE').length} coincidencias · {resultados.filter(r => r.resultado === 'NO_DISPONIBLE').length} no disponibles.
        {resultados.map(r => <p key={r.codigoRnt}>{r.nombreNegocio ?? ('RNT ' + r.codigoRnt)}: {r.resultado === 'IMPORTADO' ? 'Importado' : r.resultado === 'COINCIDENCIA_EXISTENTE' ? 'Coincidencia existente' : 'No disponible en la fuente'}</p>)}
      </div>}
      <div className="captacion-rnt-lista">
        {visibles.map(([k, grupo]) => <article className="captacion-rnt-registro" key={k}>
          <label><input type="checkbox" checked={seleccion.includes(grupo[0].codigoRnt)} disabled={importando || cargando || existentes.has(k) || (!seleccion.includes(grupo[0].codigoRnt) && seleccion.length >= 30)} onChange={e => alternar(grupo[0].codigoRnt, e.target.checked)}/> Seleccionar {grupo[0].nombreNegocio} (RNT {grupo[0].codigoRnt})</label>
          <h3>{grupo[0].nombreNegocio}</h3>
          <p>{grupo[0].municipio} · {existentes.has(k) ? 'Coincide con un prospecto visible' : 'Pendiente de revisión'}</p>
          {grupo.map(r => <p key={r.codigoRnt}>RNT {r.codigoRnt} · {r.estadoRnt} · {r.categoriaRnt}{r.subcategoriaRnt ? ' / ' + r.subcategoriaRnt : ''}</p>)}
          {grupo.length > 1 && <small>Varios registros RNT con el mismo nombre: verificar si corresponden al mismo negocio.</small>}
        </article>)}
        {!visibles.length && <p className="empty-state">No hay resultados para esta consulta o filtro.</p>}
      </div>
      <div className="captacion-admin-paginacion">
        <IonButton fill="outline" disabled={cargando || importando || pagina === 0} onClick={() => { setCategoria(''); void consultar(pagina - 1); }}>Anterior</IonButton>
        <span>Página RNT {pagina + 1}</span>
        <IonButton fill="outline" disabled={cargando || pagina >= 100 || registros.length === 0} onClick={() => { setCategoria(''); void consultar(pagina + 1); }}>Siguiente</IonButton>
      </div>
    </>}
    <a href="https://www.datos.gov.co/Comercio-Industria-y-Turismo/Registro-Nacional-de-Turismo-RNT/thwd-ivmp" target="_blank" rel="noreferrer">Consultar fuente oficial RNT</a>
  </section>;
}
