import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useConsultaApi } from '../hooks/useConsultaApi';
import { multimediaApi } from '../services/multimediaApi';
import type { MediaAssetResponse } from '../types/multimedia';

const DURACION_IMAGEN_MS = 10000;

const prioridad = (media: MediaAssetResponse) => {
  if (media.rol === 'PORTADA') return -2000;
  if (media.rol === 'VIDEO_PRINCIPAL') return -1500;
  return media.orden ?? 0;
};

const urlMedia = (media: MediaAssetResponse): string =>
  media.url || `/api/v1/public/multimedia/${encodeURIComponent(media.id)}/archivo`;

const claveMedia = (media: MediaAssetResponse): string =>
  `${media.id}:${media.version}:${urlMedia(media)}`;

export default function HeroInicioMultimedia() {
  const cargar = useCallback(
    (signal: AbortSignal) => multimediaApi.listarPublica('INICIO', 'inicio', { signal }),
    [],
  );
  const consulta = useConsultaApi<MediaAssetResponse[]>(cargar, []);
  // Una actualización de la API no debe vaciar la portada mientras llega la respuesta.
  const [medios, setMedios] = useState<MediaAssetResponse[]>([]);
  const [actual, setActual] = useState<MediaAssetResponse | null>(null);
  const [listaFallos, setListaFallos] = useState<string[]>([]);
  const [siguienteLista, setSiguienteLista] = useState<string | null>(null);
  const [avanzar, setAvanzar] = useState(false);
  const [visible, setVisible] = useState(true);
  const [sonidoActivo, setSonidoActivo] = useState(false);
  const contenedorRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    if (consulta.cargando || consulta.error) return;
    setMedios([...consulta.datos].sort((a, b) => prioridad(a) - prioridad(b)));
    if (!consulta.datos.length) {
      setActual(null);
      setSiguienteLista(null);
      setAvanzar(false);
    }
  }, [consulta.datos, consulta.cargando, consulta.error]);

  const disponibles = useMemo(
    () => medios.filter(media => !listaFallos.includes(claveMedia(media))),
    [medios, listaFallos],
  );
  const claveActual = actual ? claveMedia(actual) : null;
  const indiceActual = disponibles.findIndex(media => claveMedia(media) === claveActual);
  const candidata = disponibles.length
    ? disponibles[(indiceActual + 1) % disponibles.length]
    : null;
  const siguiente = candidata && claveMedia(candidata) !== claveActual ? candidata : null;
  const claveSiguiente = siguiente ? claveMedia(siguiente) : null;

  useEffect(() => {
    const elemento = contenedorRef.current;
    if (!elemento) return;
    const observer = new IntersectionObserver(
      entradas => setVisible(Boolean(entradas[0]?.isIntersecting) && document.visibilityState === 'visible'),
      { threshold: 0.3 },
    );
    observer.observe(elemento);
    const pagina = () => {
      const enVista = elemento.getBoundingClientRect().bottom > 0
        && elemento.getBoundingClientRect().top < window.innerHeight;
      setVisible(document.visibilityState === 'visible' && enVista);
    };
    document.addEventListener('visibilitychange', pagina);
    return () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange', pagina);
    };
  }, []);

  // El siguiente elemento ya está en el DOM, pero permanece invisible hasta que
  // la imagen termine de decodificarse o el video tenga su primer fotograma.
  useEffect(() => {
    if (!siguiente || siguienteLista !== claveSiguiente || (actual && (!avanzar || !visible))) return;
    setActual(siguiente);
    setSiguienteLista(null);
    setAvanzar(false);
  }, [actual, siguiente, claveSiguiente, siguienteLista, avanzar, visible]);

  useEffect(() => {
    if (actual?.tipo !== 'IMAGEN' || !visible || !claveSiguiente || avanzar) return;
    const temporizador = window.setTimeout(() => setAvanzar(true), DURACION_IMAGEN_MS);
    return () => window.clearTimeout(temporizador);
  }, [claveActual, actual?.tipo, visible, claveSiguiente, avanzar]);

  // La precarga de videos no los reproduce. Al pasar a primer plano se
  // conserva el nodo preparado y se inicia la reproducción sin sonido.
  useEffect(() => {
    const video = videoRef.current;
    if (!video || actual?.tipo !== 'VIDEO') return;
    let cancelado = false;
    if (visible && !avanzar) {
      void video.play().catch(() => {
        if (!cancelado && videoRef.current === video && !video.ended) setAvanzar(true);
      });
    } else {
      video.pause();
    }
    return () => {
      cancelado = true;
      video.pause();
    };
  }, [claveActual, actual?.tipo, visible, avanzar]);

  useEffect(() => {
    const video = videoRef.current;
    if (video) video.muted = !visible || !sonidoActivo;
  }, [claveActual, visible, sonidoActivo]);

  const marcarFallo = (clave: string) => {
    setListaFallos(fallos => fallos.includes(clave) ? fallos : [...fallos, clave]);
    setSiguienteLista(lista => lista === clave ? null : lista);
    if (clave === claveActual) {
      setActual(null);
      setAvanzar(false);
    }
  };

  const elementos = [actual, siguiente].filter((media): media is MediaAssetResponse => media !== null);

  return <div
    ref={contenedorRef}
    className="hero-home-media"
    style={{ backgroundImage: "url('/images/hero-mutata.webp')", backgroundPosition: 'center', backgroundSize: 'cover' }}
  >
    {elementos.map(media => {
      const clave = claveMedia(media);
      const activo = clave === claveActual;
      const estilo = { opacity: activo ? 1 : 0, pointerEvents: 'none' as const };
      return media.tipo === 'VIDEO'
        ? <video
            key={clave}
            ref={activo ? videoRef : undefined}
            className="hero-home-media-item"
            style={estilo}
            playsInline
            preload="auto"
            muted={!activo || !visible || !sonidoActivo}
            poster={media.thumbnailUrl ?? undefined}
            onLoadedData={() => { if (!activo) setSiguienteLista(clave); }}
            onError={() => marcarFallo(clave)}
            onEnded={() => {
              if (!activo) return;
              if (claveSiguiente) {
                setAvanzar(true);
              } else {
                const video = videoRef.current;
                if (video && visible) {
                  video.currentTime = 0;
                  void video.play().catch(() => undefined);
                }
              }
            }}
          >
            <source src={urlMedia(media)} type={media.mimeType ?? undefined} onError={() => marcarFallo(clave)}/>
          </video>
        : <img
            key={clave}
            className="hero-home-media-item"
            style={estilo}
            src={urlMedia(media)}
            alt=""
            loading="eager"
            decoding="async"
            fetchPriority={activo || !actual ? 'high' : 'auto'}
            onLoad={event => {
              if (activo) return;
              const imagen = event.currentTarget;
              void imagen.decode().then(() => {
                if (imagen.isConnected) setSiguienteLista(clave);
              }).catch(() => {
                if (imagen.isConnected) marcarFallo(clave);
              });
            }}
            onError={() => marcarFallo(clave)}
          />;
    })}
    <div className="hero-home-shade" aria-hidden="true"/>
    {actual?.tipo === 'VIDEO' && <button
      type="button"
      className="hero-home-sound"
      onClick={() => setSonidoActivo(valor => !valor)}
      aria-label={sonidoActivo ? 'Silenciar video' : 'Activar sonido del video'}
      title={sonidoActivo ? 'Silenciar' : 'Activar sonido'}
    >
      <span aria-hidden="true">{sonidoActivo ? '🔊' : '🔇'}</span>
      <span>{sonidoActivo ? 'Sonido activado' : 'Activar sonido'}</span>
    </button>}
  </div>;
}
