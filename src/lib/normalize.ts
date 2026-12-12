// Normalización de texto en español para comparar nombres de alimentos.

/** minúsculas, sin tildes, sin signos. */
export function norm(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/ñ/g, 'n')
    .replace(/[^a-z0-9/.\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Singular aproximado de una palabra en español. */
export function singular(w: string): string {
  if (w.length <= 3) return w;
  if (w.endsWith('ces')) return w.slice(0, -3) + 'z'; // nueces -> nuez
  if (w.endsWith('es') && w.length > 4 && 'lnrdj'.includes(w[w.length - 3])) {
    return w.slice(0, -2); // panes -> pan, jamones -> jamon
  }
  if (w.endsWith('s') && !w.endsWith('ss')) return w.slice(0, -1); // huevos -> huevo
  return w;
}

export const STOPWORDS = new Set([
  'de', 'del', 'la', 'el', 'los', 'las', 'al', 'a', 'en', 'para', 'por', 'sin', 'mi', 'su', 'lo',
  'tipo', 'como', 'unos', 'unas', 'algo', 'poco', 'poquito', 'harto', 'o', 'u',
  'desayuno', 'almuerzo', 'once', 'cena', 'snack', 'comi', 'tome', 'me', 'servi', 'hoy'
]);

/** Palabras que indican estado del alimento; se usan como pista, no para comparar el nombre. */
export const STATE_WORDS: Record<string, 'crudo' | 'cocido'> = {
  crudo: 'crudo', cruda: 'crudo', crudos: 'crudo', crudas: 'crudo',
  cocido: 'cocido', cocida: 'cocido', cocidos: 'cocido', cocidas: 'cocido',
  hervido: 'cocido', hervida: 'cocido', plancha: 'cocido', horneado: 'cocido', horneada: 'cocido'
};

/** Tokens comparables de un nombre (sin stopwords ni palabras de estado). */
export function tokens(s: string): string[] {
  return norm(s)
    .split(' ')
    .filter((t) => t && !STOPWORDS.has(t))
    .map(singular)
    .filter((t) => !STATE_WORDS[t]);
}

export function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  const m = a.length, n = b.length;
  if (!m) return n;
  if (!n) return m;
  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = cur;
  }
  return prev[n];
}

/** Dos tokens "coinciden" si son iguales o (si son largos) difieren en 1 letra. */
export function tokenMatch(a: string, b: string): boolean {
  if (a === b) return true;
  if (a.length >= 5 && b.length >= 5 && levenshtein(a, b) <= 1) return true;
  return false;
}

/** Convierte "92,5" o "92.5" en número. */
export function parseNum(s: string): number {
  const n = parseFloat(String(s).replace(',', '.'));
  return Number.isFinite(n) ? n : NaN;
}

export function round(n: number, d = 0): number {
  const k = 10 ** d;
  return Math.round(n * k) / k;
}
