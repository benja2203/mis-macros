import { useCallback, useState } from 'react';
import Sheet from './Sheet';
import Scanner from './Scanner';
import FoodForm from './FoodForm';
import { db } from '../db';
import { lookupBarcode } from '../lib/off';
import { saveFood } from '../lib/actions';
import type { Food } from '../types';
import { useApp } from '../hooks';

type Step =
  | { k: 'scan' }
  | { k: 'loading'; code: string }
  | { k: 'form'; code: string; initial: Partial<Food>; note: string };

/** Escanear → buscar en mi biblioteca → Open Food Facts → formulario de etiqueta. */
export default function ScanFlow({ onClose, onFood }: { onClose: () => void; onFood: (f: Food, isNew: boolean) => void }) {
  const { toast } = useApp();
  const [step, setStep] = useState<Step>({ k: 'scan' });

  const onCode = useCallback(async (code: string) => {
    const mine = await db.foods.where('barcode').equals(code).first();
    if (mine) {
      onFood(mine, false);
      return;
    }
    setStep({ k: 'loading', code });
    try {
      if (!navigator.onLine) throw new Error('offline');
      const p = await lookupBarcode(code, AbortSignal.timeout?.(10000));
      if (p) {
        setStep({
          k: 'form', code,
          initial: {
            name: p.name, brand: p.brand, barcode: code, basis: p.basis, per100: p.per100,
            units: p.servingGrams ? [{ name: 'porción', grams: p.servingGrams }] : [],
            defaultUnit: p.servingGrams ? 'porción' : p.basis, confidence: 'off', source: 'Open Food Facts'
          },
          note: p.complete
            ? 'Encontrado en Open Food Facts. Compáralo con la etiqueta: si corriges algo, cambia la confiabilidad a “Etiqueta”.'
            : 'Encontrado en Open Food Facts pero con datos incompletos. Complétalos con la etiqueta.'
        });
      } else {
        setStep({ k: 'form', code, initial: { barcode: code, confidence: 'etiqueta', source: 'Etiqueta' }, note: 'No está en Open Food Facts. Ingresa los datos de la etiqueta (una vez) y quedará guardado.' });
      }
    } catch {
      setStep({ k: 'form', code, initial: { barcode: code, confidence: 'etiqueta', source: 'Etiqueta' }, note: 'Sin conexión o Open Food Facts no respondió. Ingresa los datos de la etiqueta.' });
    }
  }, [onFood]);

  return (
    <Sheet title={step.k === 'form' ? 'Datos del producto' : 'Escanear código'} onClose={onClose}>
      {step.k === 'scan' && <Scanner onCode={onCode} />}
      {step.k === 'loading' && <div className="empty">Buscando {step.code} en Open Food Facts…</div>}
      {step.k === 'form' && (
        <FoodForm
          initial={step.initial}
          note={step.note}
          onCancel={onClose}
          onSave={async (f) => {
            await saveFood(f);
            toast('Producto guardado en tu biblioteca');
            onFood(f, true);
          }}
        />
      )}
    </Sheet>
  );
}
