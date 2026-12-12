import { useEffect, useRef, useState } from 'react';

declare global {
  interface Window {
    BarcodeDetector?: new (opts?: { formats: string[] }) => { detect: (src: CanvasImageSource) => Promise<{ rawValue: string }[]> };
  }
}

const FORMATS = ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128'];

/** Cámara + lector de código de barras. Usa BarcodeDetector (Chrome Android) y si no existe, ZXing. */
export default function Scanner({ onCode }: { onCode: (code: string) => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const [error, setError] = useState('');
  const [manual, setManual] = useState('');
  const done = useRef(false);
  const cb = useRef(onCode);
  cb.current = onCode;

  useEffect(() => {
    let stream: MediaStream | null = null;
    let raf = 0;
    let stopZxing: (() => void) | null = null;
    let cancelled = false;

    const found = (code: string) => {
      if (done.current) return;
      done.current = true;
      navigator.vibrate?.(80);
      cb.current(code);
    };

    (async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia) throw new Error('Este navegador no permite usar la cámara (se necesita HTTPS).');
        if (window.BarcodeDetector) {
          stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 } }, audio: false });
          if (cancelled || !video.current) return;
          video.current.srcObject = stream;
          await video.current.play();
          const det = new window.BarcodeDetector({ formats: FORMATS });
          let last = 0;
          const loop = async (t: number) => {
            if (cancelled || done.current) return;
            if (t - last > 200 && video.current && video.current.readyState >= 2) {
              last = t;
              try {
                const codes = await det.detect(video.current);
                if (codes[0]?.rawValue) return found(codes[0].rawValue);
              } catch {
                /* sigue intentando */
              }
            }
            raf = requestAnimationFrame(loop);
          };
          raf = requestAnimationFrame(loop);
        } else {
          const { BrowserMultiFormatReader } = await import('@zxing/browser');
          if (cancelled || !video.current) return;
          const reader = new BrowserMultiFormatReader();
          const controls = await reader.decodeFromConstraints({ video: { facingMode: 'environment' } }, video.current, (res) => {
            if (res) found(res.getText());
          });
          stopZxing = () => controls.stop();
          if (cancelled) stopZxing();
        }
      } catch (e) {
        const msg = e instanceof Error ? e.message : String(e);
        setError(/denied|permission|NotAllowed/i.test(msg) ? 'No hay permiso para usar la cámara. Actívalo en los ajustes del navegador.' : msg);
      }
    })();

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      stopZxing?.();
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  return (
    <div className="stack">
      {!error && (
        <div className="scanner">
          <video ref={video} playsInline muted />
          <div className="frame" />
        </div>
      )}
      {error && <div className="card bad small">{error}</div>}
      <p className="small muted center">Apunta al código de barras. También puedes escribirlo:</p>
      <div className="row">
        <input type="text" inputMode="numeric" className="grow" placeholder="Ej: 7801234567890" value={manual} onChange={(e) => setManual(e.target.value.replace(/\D/g, ''))} aria-label="Código manual" />
        <button className="btn blue" disabled={manual.length < 6} onClick={() => onCode(manual)}>Buscar</button>
      </div>
    </div>
  );
}
