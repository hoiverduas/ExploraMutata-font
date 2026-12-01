import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { IonButton, IonContent, IonPage, IonSpinner } from '@ionic/react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import BrandHeader from '../components/BrandHeader';
import { usuariosApi } from '../services/usuariosApi';
import type { DatosRegistroTurista } from '../types/usuario';
import { privacidadApi, type DocumentoLegal } from '../services/privacidadApi';
import DocumentoLegalModal from '../components/legal/DocumentoLegalModal';

export default function RegistroTuristaPage() {
  const navigate = useNavigate();
  const [search] = useSearchParams();
  const continuar = search.get('continuar');
  const continuarLocal = continuar?.startsWith('/') && !continuar.startsWith('//') ? continuar : null;
  const registroOperador = continuarLocal === '/operador/solicitud';
  const rutaLogin = continuarLocal ? `/ingresar?continuar=${encodeURIComponent(continuarLocal)}` : '/ingresar';
  const [form, setForm] = useState<DatosRegistroTurista>({ nombres:'', apellidos:'', correo:'', telefono:'', contrasena:'' });
  const [confirmacion, setConfirmacion] = useState('');
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState('');
  const [documentos, setDocumentos] = useState<DocumentoLegal[]>([]);
  const [cargandoDocumentos, setCargandoDocumentos] = useState(true);
  const [errorDocumentos, setErrorDocumentos] = useState('');
  const [intentoDocumentos, setIntentoDocumentos] = useState(0);
  const [documentoAbierto, setDocumentoAbierto] = useState<DocumentoLegal | null>(null);
  const [versionTerminos, setVersionTerminos] = useState('');
  const [versionTratamientoDatos, setVersionTratamientoDatos] = useState('');
  const [autorizaCorreoComercial, setAutorizaCorreoComercial] = useState(false);
  const [autorizaWhatsappComercial, setAutorizaWhatsappComercial] = useState(false);
  const terminos = documentos.find(d => d.tipo === 'TERMINOS');
  const privacidad = documentos.find(d => d.tipo === 'TRATAMIENTO_DATOS');
  const aceptaTerminos = !!terminos && versionTerminos === terminos.version;
  const aceptaTratamientoDatos = !!privacidad && versionTratamientoDatos === privacidad.version;

  useEffect(() => {
    let activo = true;
    setCargandoDocumentos(true);
    setErrorDocumentos('');
    privacidadApi.documentos().then(lista => {
      if (!activo) return;
      setDocumentos(lista);
      if (!lista.some(d => d.tipo === 'TERMINOS') || !lista.some(d => d.tipo === 'TRATAMIENTO_DATOS'))
        setErrorDocumentos('Los documentos legales no están disponibles. Inténtalo más tarde.');
    }).catch(() => {
      if (activo) { setDocumentos([]); setErrorDocumentos('No pudimos consultar los documentos legales.'); }
    }).finally(() => { if (activo) setCargandoDocumentos(false); });
    return () => { activo = false; };
  }, [intentoDocumentos]);

  function aceptarDocumento(documento: DocumentoLegal) {
    if (documento.tipo === 'TERMINOS') setVersionTerminos(documento.version);
    if (documento.tipo === 'TRATAMIENTO_DATOS') setVersionTratamientoDatos(documento.version);
    setDocumentoAbierto(null);
  }

  const change = (key: keyof DatosRegistroTurista, value: string) => setForm(prev => ({ ...prev, [key]: value }));

  async function registrar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); setError('');
    if (!aceptaTerminos || !aceptaTratamientoDatos || cargandoDocumentos)
      return setError('Debes consultar y aceptar los documentos legales.');
    if (autorizaWhatsappComercial && !form.telefono.trim())
      return setError('Ingresa tu celular para autorizar mensajes por WhatsApp.');
    if (form.contrasena.length < 12 || form.contrasena.length > 128) return setError('La contraseña debe tener entre 12 y 128 caracteres.');
    if (form.contrasena !== confirmacion) return setError('Las contraseñas no coinciden.');
    setCargando(true);
    try {
      await usuariosApi.registroTurista({ ...form, correo: form.correo.trim().toLowerCase(),
        aceptaTerminos, aceptaTratamientoDatos, versionTerminos, versionTratamientoDatos,
        autorizaCorreoComercial, autorizaWhatsappComercial });
      setForm({ nombres:'', apellidos:'', correo:'', telefono:'', contrasena:'' });
      setConfirmacion('');
      const parametros = new URLSearchParams({ registrado: '1' });
      if (continuarLocal) parametros.set('continuar', continuarLocal);
      navigate(`/ingresar?${parametros}`, { replace: true });
    } catch (err) {
      setIntentoDocumentos(n => n + 1);
      setError(err instanceof Error ? err.message : 'No se pudo completar el registro.');
    } finally { setCargando(false); }
  }

  return <IonPage><BrandHeader mostrarGestion={false}/><IonContent fullscreen>
    <main className="auth-layout page-width">
      <section className="auth-illustration"><span className="eyebrow">EXPLORA MUTATÁ</span>{registroOperador ? <><h1>Tu negocio <em>empieza aquí.</em></h1><p>Crea tu cuenta personal y continúa a la solicitud de operador. El rol de operador se habilita después de la aprobación administrativa.</p></> : <><h1>Viajar empieza <em>por descubrir.</em></h1><p>Crea tu cuenta para formar parte de la comunidad viajera de Mutatá. El registro público siempre crea un perfil TURISTA.</p></>}</section>
      <section className="auth-card"><span className="eyebrow">CREA TU CUENTA</span><h2>{registroOperador ? 'Crea tu cuenta para ser operador' : 'Registro de turista'}</h2>
        <form className="auth-form" onSubmit={registrar}>
          <div className="auth-grid">
            <label>Nombres *<input required maxLength={120} autoComplete="given-name" value={form.nombres} onChange={e=>change('nombres',e.target.value)} /></label>
            <label>Apellidos *<input required maxLength={120} autoComplete="family-name" value={form.apellidos} onChange={e=>change('apellidos',e.target.value)} /></label>
          </div>
          <label>Correo electrónico *<input type="email" required maxLength={254} autoComplete="email" value={form.correo} onChange={e=>change('correo',e.target.value)} /></label>
          <label>Celular<input type="tel" maxLength={30} autoComplete="tel" value={form.telefono} onChange={e=>change('telefono',e.target.value)} placeholder="Ej. 3104567890" /></label>
          <label>Contraseña *<input type="password" required minLength={12} maxLength={128} autoComplete="new-password" value={form.contrasena} onChange={e=>change('contrasena',e.target.value)} placeholder="Mínimo 12 caracteres" /></label>
          <label>Confirma tu contraseña *<input type="password" required minLength={12} autoComplete="new-password" value={confirmacion} onChange={e=>setConfirmacion(e.target.value)} /></label>
          <fieldset className="legal-acceptances">
            <legend>Términos y privacidad</legend>
            {cargandoDocumentos && <p role="status">Consultando documentos legales…</p>}
            {errorDocumentos && <div role="alert" className="notice-error">{errorDocumentos} <button type="button" className="legal-link" onClick={() => setIntentoDocumentos(n => n + 1)}>Reintentar</button></div>}
            <div className="legal-check">
              <input id="acepta-terminos" type="checkbox" checked={aceptaTerminos} disabled={!terminos || cargandoDocumentos} onChange={e => e.target.checked ? setDocumentoAbierto(terminos ?? null) : setVersionTerminos('')} />
              <span><label htmlFor="acepta-terminos">He leído y acepto los</label> <button type="button" className="legal-link" disabled={!terminos} onClick={() => setDocumentoAbierto(terminos ?? null)}>Términos y condiciones</button> *</span>
            </div>
            <div className="legal-check">
              <input id="acepta-privacidad" type="checkbox" checked={aceptaTratamientoDatos} disabled={!privacidad || cargandoDocumentos} onChange={e => e.target.checked ? setDocumentoAbierto(privacidad ?? null) : setVersionTratamientoDatos('')} />
              <span><label htmlFor="acepta-privacidad">He leído y autorizo el tratamiento de mis datos conforme a la</label> <button type="button" className="legal-link" disabled={!privacidad} onClick={() => setDocumentoAbierto(privacidad ?? null)}>Política de tratamiento de datos personales</button> *</span>
            </div>
            <label className="legal-check"><input type="checkbox" checked={autorizaCorreoComercial} onChange={e => setAutorizaCorreoComercial(e.target.checked)} /> Deseo recibir promociones por correo electrónico (opcional).</label>
            <label className="legal-check"><input type="checkbox" checked={autorizaWhatsappComercial} onChange={e => setAutorizaWhatsappComercial(e.target.checked)} /> Deseo recibir promociones por WhatsApp (opcional).</label>
            <p className="legal-help">* Aceptaciones obligatorias. Puedes crear tu cuenta sin recibir publicidad.</p>
          </fieldset>
          {error && <div className="notice-error" role="alert">{error}</div>}
          <IonButton type="submit" expand="block" className="btn-explora" disabled={cargando || cargandoDocumentos || !aceptaTerminos || !aceptaTratamientoDatos}>{cargando ? <><IonSpinner name="dots"/> Registrando…</> : 'Crear mi cuenta'}</IonButton>
        </form>
        <p className="auth-footer">¿Ya tienes cuenta? <Link to={rutaLogin}>Inicia sesión</Link>.</p>
      </section>
    </main>
  </IonContent><DocumentoLegalModal documento={documentoAbierto} cerrar={() => setDocumentoAbierto(null)} aceptar={aceptarDocumento}/></IonPage>;
}
