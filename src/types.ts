// Tipos compartidos de la app.

/** Macros por 100 g (o 100 ml). */
export interface Macros {
  kcal: number;
  p: number; // proteína g
  c: number; // carbohidratos g
  f: number; // grasas g
}

/** Confiabilidad del dato, de mayor a menor. */
export type Confidence = 'etiqueta' | 'off' | 'referencia' | 'estimado';

export type FoodState = 'crudo' | 'cocido' | 'na';

export interface Unit {
  name: string; // ej: "unidad", "rebanada", "taza"
  grams: number; // gramos (o ml) que equivale 1 unidad
}

export interface Food {
  id: string;
  name: string;
  brand?: string;
  aliases: string[]; // sinónimos para el registro por texto
  barcode?: string;
  basis: 'g' | 'ml';
  per100: Macros;
  units: Unit[];
  defaultUnit: string; // nombre de la unidad por defecto (o "g")
  state: FoodState;
  confidence: Confidence;
  source?: string;
  tags: string[]; // 'economico', 'rapido'
  noSuggest?: boolean;
  createdAt: number;
  updatedAt: number;
}

export type Meal = 'desayuno' | 'almuerzo' | 'snack' | 'once' | 'cena';

export interface Entry {
  id: string;
  date: string; // día lógico YYYY-MM-DD
  time: number; // timestamp ms
  meal: Meal;
  foodId: string;
  name: string; // copia del nombre al momento de registrar
  qty: number;
  unit: string;
  grams: number;
  kcal: number;
  p: number;
  c: number;
  f: number;
}

export interface SavedMealItem {
  foodId: string;
  qty: number;
  unit: string;
}

export interface SavedMeal {
  id: string;
  name: string;
  meal?: Meal;
  items: SavedMealItem[];
}

export interface WeightLog {
  date: string; // YYYY-MM-DD calendario
  kg: number;
}

export interface Settings {
  sex: 'm' | 'f';
  age: number;
  heightCm: number;
  weightKg: number; // peso de referencia si no hay registros
  activity: number; // factor de actividad
  ratePct: number; // % del peso corporal a bajar por semana (máx 1)
  kcalOverride?: number; // si se fija a mano
  proteinMin: number;
  proteinIdeal: number;
  dayCutoffHour: number; // hora en que cambia el día (ej: 4 = 4 AM)
  kitchenClose: string; // "HH:MM"
  fastHours: number;
  seeded?: boolean;
}

export const MEALS: { id: Meal; label: string }[] = [
  { id: 'desayuno', label: 'Desayuno' },
  { id: 'almuerzo', label: 'Almuerzo' },
  { id: 'snack', label: 'Snack' },
  { id: 'once', label: 'Once' },
  { id: 'cena', label: 'Cena' }
];

export const CONFIDENCE_LABEL: Record<Confidence, string> = {
  etiqueta: 'Etiqueta',
  off: 'Open Food Facts',
  referencia: 'Referencia',
  estimado: 'Estimado'
};
