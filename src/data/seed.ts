// Biblioteca inicial. TODOS los valores son ESTIMADOS (marcados así en la app)
// a partir de USDA FoodData Central y promedios de etiquetas/tablas chilenas.
// Corrígelos con la etiqueta de tus productos: así pasan a confianza "Etiqueta".
import type { Food, FoodState, SavedMeal } from '../types';

type U = [string, number];
interface S {
  id: string;
  name: string;
  aliases: string[];
  m: [number, number, number, number]; // kcal, P, C, G por 100 g/ml
  units: U[];
  def: string;
  state?: FoodState;
  basis?: 'g' | 'ml';
  tags?: string[];
  noSuggest?: boolean;
  src?: string;
}

const USDA = 'USDA FoodData Central (estimado)';
const CL = 'Promedio etiquetas/tablas Chile (estimado)';
const GEN = 'Valor genérico (estimado) – revisa tu etiqueta';

const S: S[] = [
  // Panes
  { id: 'marraqueta', name: 'Marraqueta', aliases: ['pan', 'pan batido', 'pan frances', 'pan marraqueta', 'pan corriente'], m: [270, 8.6, 56, 1.4], units: [['unidad', 100]], def: 'unidad', tags: ['economico'], noSuggest: true, src: CL },
  { id: 'hallulla', name: 'Hallulla', aliases: ['pan hallulla', 'hayulla', 'allulla'], m: [295, 8.4, 54, 5.2], units: [['unidad', 90]], def: 'unidad', tags: ['economico'], noSuggest: true, src: CL },
  { id: 'pan-molde', name: 'Pan de molde blanco', aliases: ['pan de molde', 'pan molde', 'pan blanco'], m: [265, 8.5, 49, 3.5], units: [['rebanada', 27]], def: 'rebanada', noSuggest: true, src: CL },
  { id: 'pan-molde-integral', name: 'Pan de molde integral', aliases: ['pan integral', 'pan molde integral'], m: [250, 10, 43, 4], units: [['rebanada', 30]], def: 'rebanada', noSuggest: true, src: CL },

  // Lácteos y fiambres
  { id: 'queso-gauda', name: 'Queso gauda laminado', aliases: ['queso', 'queso laminado', 'queso gauda', 'queso mantecoso', 'queso chanco'], m: [356, 24.9, 2.2, 27.4], units: [['rebanada', 18]], def: 'rebanada', noSuggest: true, src: USDA },
  { id: 'quesillo', name: 'Quesillo', aliases: ['quesillo fresco', 'queso fresco'], m: [180, 15, 3, 12], units: [['rebanada', 30]], def: 'rebanada', tags: ['rapido'], src: CL },
  { id: 'jamon-cerdo', name: 'Jamón sándwich (cerdo)', aliases: ['jamon', 'jamon de cerdo', 'jamon sandwich', 'jamon acaramelado'], m: [140, 16, 3, 7], units: [['rebanada', 15]], def: 'rebanada', tags: ['rapido'], src: CL },
  { id: 'jamon-pavo', name: 'Jamón de pavo', aliases: ['jamon de pavo', 'pavo', 'jamon pechuga de pavo'], m: [105, 17, 2.5, 3], units: [['rebanada', 15]], def: 'rebanada', tags: ['rapido'], src: CL },
  { id: 'leche-desc', name: 'Leche descremada', aliases: ['leche', 'leche desc', 'leche descremada'], m: [35, 3.4, 4.9, 0.1], units: [['vaso', 200], ['taza', 200], ['chorrito', 50]], def: 'vaso', basis: 'ml', noSuggest: true, src: USDA },
  { id: 'leche-semi', name: 'Leche semidescremada', aliases: ['leche semi', 'leche semidescremada'], m: [46, 3.3, 4.8, 1.5], units: [['vaso', 200], ['taza', 200], ['chorrito', 50]], def: 'vaso', basis: 'ml', noSuggest: true, src: USDA },
  { id: 'yogur-protein', name: 'Yogur alto en proteína', aliases: ['yogur protein', 'yogurt proteina', 'yogur proteina', 'yogur', 'yogurt'], m: [62, 9.5, 5, 0.4], units: [['unidad', 155]], def: 'unidad', tags: ['rapido'], src: GEN },

  // Huevos y proteínas
  { id: 'huevo', name: 'Huevo', aliases: ['huevo duro', 'huevo cocido', 'huevo a la copa', 'huevo entero'], m: [155, 12.6, 1.1, 10.6], units: [['unidad', 50]], def: 'unidad', tags: ['economico', 'rapido'], src: USDA },
  { id: 'clara', name: 'Clara de huevo', aliases: ['clara', 'claras de huevo'], m: [52, 10.9, 0.7, 0.2], units: [['unidad', 33]], def: 'unidad', tags: ['economico', 'rapido'], src: USDA },
  { id: 'atun-agua', name: 'Atún en agua (escurrido)', aliases: ['atun', 'atun en agua', 'lata de atun', 'atun lomito', 'lomitos de atun'], m: [116, 26, 0, 0.8], units: [['lata', 120], ['cucharada', 15]], def: 'lata', tags: ['economico', 'rapido'], src: USDA },
  { id: 'atun-aceite', name: 'Atún en aceite (escurrido)', aliases: ['atun en aceite'], m: [198, 29, 0, 8.2], units: [['lata', 120]], def: 'lata', tags: ['rapido'], src: USDA },
  { id: 'proteina', name: 'Proteína Predator Isolate', aliases: ['proteina', 'proteina en polvo', 'whey', 'predator', 'isolate', 'batido', 'batido de proteina', 'shake'], m: [375, 84, 4, 1.5], units: [['scoop', 32]], def: 'scoop', tags: ['rapido'], src: GEN },
  { id: 'barra-proteina', name: 'Barra de proteína', aliases: ['barra proteica', 'barrita', 'barrita de proteina', 'barra'], m: [380, 33, 38, 12], units: [['unidad', 45]], def: 'unidad', tags: ['rapido'], src: GEN },
  { id: 'pechuga-cocida', name: 'Pechuga de pollo', aliases: ['pollo', 'pechuga', 'pechuga de pollo', 'pollo a la plancha', 'pollo al horno', 'pollo asado'], m: [165, 31, 0, 3.6], units: [['porción', 130]], def: 'porción', state: 'cocido', tags: ['economico'], src: USDA },
  { id: 'pechuga-cruda', name: 'Pechuga de pollo', aliases: ['pollo', 'pechuga', 'pechuga de pollo'], m: [120, 22.5, 0, 2.6], units: [['porción', 150]], def: 'porción', state: 'crudo', noSuggest: true, src: USDA },
  { id: 'trutro', name: 'Trutro de pollo sin piel', aliases: ['trutro', 'tuto', 'pierna de pollo', 'trutro de pollo', 'pollo trutro'], m: [179, 24.8, 0, 8.2], units: [['trutro entero', 150], ['trutro corto', 60]], def: 'trutro entero', state: 'cocido', src: USDA },
  { id: 'trutro-piel', name: 'Trutro de pollo con piel', aliases: ['trutro con piel', 'tuto con piel', 'pollo con piel'], m: [232, 23.3, 0, 15.3], units: [['trutro entero', 150], ['trutro corto', 60]], def: 'trutro entero', state: 'cocido', noSuggest: true, src: USDA },
  { id: 'carne-magra', name: 'Carne de vacuno magra', aliases: ['carne', 'bistec', 'carne asada', 'carne al horno', 'posta', 'asiento', 'filete', 'lomo', 'carne de vacuno'], m: [195, 30, 0, 8], units: [['porción', 120]], def: 'porción', state: 'cocido', src: USDA },
  { id: 'molida-cocida', name: 'Carne molida 10% grasa', aliases: ['carne molida', 'molida'], m: [217, 26.1, 0, 11.7], units: [['porción', 100], ['taza', 120]], def: 'porción', state: 'cocido', src: USDA },
  { id: 'molida-cruda', name: 'Carne molida 10% grasa', aliases: ['carne molida', 'molida'], m: [176, 20, 0, 10], units: [['porción', 125]], def: 'porción', state: 'crudo', noSuggest: true, src: USDA },
  { id: 'nugget', name: 'Nuggets de pollo', aliases: ['nugget', 'nugget de pollo', 'nuggets'], m: [270, 14, 17, 16], units: [['unidad', 18]], def: 'unidad', noSuggest: true, src: GEN },
  { id: 'vienesa', name: 'Vienesa', aliases: ['salchicha', 'hot dog', 'vienesas'], m: [270, 11, 3.5, 23.5], units: [['unidad', 45]], def: 'unidad', noSuggest: true, src: CL },
  { id: 'lentejas', name: 'Lentejas', aliases: ['lenteja', 'lentejas guisadas'], m: [116, 9, 20, 0.4], units: [['plato', 250], ['taza', 200]], def: 'plato', state: 'cocido', tags: ['economico'], src: USDA },
  { id: 'porotos', name: 'Porotos', aliases: ['poroto', 'porotos con riendas', 'frijoles'], m: [127, 8.7, 22.8, 0.5], units: [['plato', 250], ['taza', 180]], def: 'plato', state: 'cocido', tags: ['economico'], src: USDA },

  // Carbohidratos
  { id: 'arroz-cocido', name: 'Arroz blanco', aliases: ['arroz', 'arroz blanco', 'arroz graneado'], m: [130, 2.7, 28, 0.3], units: [['taza', 160], ['porción', 150], ['cucharada', 20]], def: 'taza', state: 'cocido', noSuggest: true, src: USDA },
  { id: 'arroz-crudo', name: 'Arroz blanco', aliases: ['arroz', 'arroz blanco'], m: [360, 6.6, 79, 0.6], units: [['taza', 185], ['porción', 60]], def: 'porción', state: 'crudo', noSuggest: true, src: USDA },
  { id: 'fideos-cocidos', name: 'Fideos', aliases: ['fideo', 'tallarines', 'spaghetti', 'espagueti', 'pasta', 'corbatitas', 'espirales', 'mostacholes', 'cabellos de angel'], m: [158, 5.8, 31, 0.9], units: [['plato', 250], ['taza', 140]], def: 'plato', state: 'cocido', noSuggest: true, src: USDA },
  { id: 'fideos-crudos', name: 'Fideos', aliases: ['fideo', 'tallarines', 'pasta'], m: [371, 13, 75, 1.5], units: [['porción', 80]], def: 'porción', state: 'crudo', noSuggest: true, src: USDA },
  { id: 'pure', name: 'Puré de papas casero', aliases: ['pure', 'pure de papa', 'pure de papas', 'pure casero'], m: [113, 1.9, 16.8, 4.2], units: [['plato', 200], ['taza', 210], ['cucharada', 25]], def: 'plato', noSuggest: true, src: USDA },
  { id: 'papa-cocida', name: 'Papa', aliases: ['papa', 'papa cocida', 'papas cocidas', 'papa al horno'], m: [87, 1.9, 20, 0.1], units: [['unidad', 150]], def: 'unidad', state: 'cocido', noSuggest: true, src: USDA },
  { id: 'papas-fritas', name: 'Papas fritas', aliases: ['papas fritas', 'papa frita', 'papitas fritas'], m: [312, 3.4, 41, 15], units: [['porción', 120], ['plato', 200]], def: 'porción', noSuggest: true, src: USDA },
  { id: 'avena', name: 'Avena', aliases: ['avena tradicional', 'avena instantanea', 'copos de avena'], m: [379, 13.2, 67.7, 6.5], units: [['porción', 40], ['cucharada', 10], ['taza', 80]], def: 'porción', tags: ['economico'], noSuggest: true, src: USDA },
  { id: 'salsa-tomate', name: 'Salsa de tomate casera', aliases: ['salsa', 'salsa de tomate', 'pomarola', 'salsa pomarola'], m: [50, 1.5, 8, 1.5], units: [['porción', 100], ['cucharada', 15]], def: 'porción', noSuggest: true, src: GEN },
  { id: 'salsa-bolonesa', name: 'Salsa boloñesa', aliases: ['salsa bolonesa', 'bolonesa', 'bolognesa', 'salsa con carne'], m: [130, 8, 5, 8.5], units: [['porción', 120]], def: 'porción', noSuggest: true, src: GEN },

  // Frutas y verduras
  { id: 'palta', name: 'Palta Hass', aliases: ['palta', 'aguacate', 'palta hass'], m: [160, 2, 8.5, 14.7], units: [['porción', 50], ['unidad', 136], ['cucharada', 15]], def: 'porción', noSuggest: true, src: USDA },
  { id: 'platano', name: 'Plátano', aliases: ['banana', 'platano'], m: [89, 1.1, 22.8, 0.3], units: [['unidad', 120]], def: 'unidad', noSuggest: true, src: USDA },
  { id: 'manzana', name: 'Manzana', aliases: ['manzana verde', 'manzana roja'], m: [52, 0.3, 14, 0.2], units: [['unidad', 180]], def: 'unidad', noSuggest: true, src: USDA },
  { id: 'ensalada', name: 'Ensalada surtida (sin aliño)', aliases: ['ensalada', 'lechuga', 'ensalada surtida', 'ensalada chilena'], m: [20, 1, 4, 0.2], units: [['plato', 150]], def: 'plato', noSuggest: true, src: GEN },
  { id: 'tomate', name: 'Tomate', aliases: ['tomates'], m: [18, 0.9, 3.9, 0.2], units: [['unidad', 120]], def: 'unidad', noSuggest: true, src: USDA },

  // Grasas, extras y picoteo
  { id: 'aceite', name: 'Aceite', aliases: ['aceite de oliva', 'aceite vegetal', 'alino', 'aceite maravilla'], m: [884, 0, 0, 100], units: [['cucharada', 13.5], ['cucharadita', 4.5]], def: 'cucharadita', noSuggest: true, src: USDA },
  { id: 'mayonesa', name: 'Mayonesa', aliases: ['mayo'], m: [680, 1, 0.6, 75], units: [['cucharada', 14], ['cucharadita', 5]], def: 'cucharadita', noSuggest: true, src: USDA },
  { id: 'mantequilla', name: 'Mantequilla', aliases: ['margarina'], m: [717, 0.9, 0.1, 81], units: [['cucharadita', 5]], def: 'cucharadita', noSuggest: true, src: USDA },
  { id: 'cafe', name: 'Café', aliases: ['cafe negro', 'nescafe', 'cafe instantaneo', 'cafecito'], m: [1, 0.1, 0, 0], units: [['taza', 200]], def: 'taza', basis: 'ml', noSuggest: true, src: USDA },
  { id: 'azucar', name: 'Azúcar', aliases: ['azucar'], m: [387, 0, 100, 0], units: [['cucharadita', 5]], def: 'cucharadita', noSuggest: true, src: USDA },
  { id: 'bebida', name: 'Bebida azucarada', aliases: ['bebida', 'coca cola', 'gaseosa', 'jugo en caja', 'jugo'], m: [42, 0, 10.6, 0], units: [['vaso', 250], ['lata', 350]], def: 'vaso', basis: 'ml', noSuggest: true, src: GEN },
  { id: 'bebida-zero', name: 'Bebida zero', aliases: ['bebida zero', 'coca zero', 'bebida light', 'coca cola zero'], m: [0.3, 0, 0, 0], units: [['vaso', 250], ['lata', 350]], def: 'vaso', basis: 'ml', noSuggest: true, src: GEN },
  { id: 'queque', name: 'Queque casero', aliases: ['queque', 'bizcocho', 'keke', 'queque de vainilla'], m: [370, 5.5, 52, 16], units: [['trozo', 60]], def: 'trozo', noSuggest: true, src: GEN },
  { id: 'mani', name: 'Maní tostado', aliases: ['mani', 'mani salado', 'mani sin sal'], m: [585, 24, 21, 50], units: [['punado', 30]], def: 'punado', noSuggest: true, src: USDA }
];

export function seedFoods(now = Date.now()): Food[] {
  return S.map((s) => ({
    id: 'seed-' + s.id,
    name: s.name,
    aliases: s.aliases,
    basis: s.basis ?? 'g',
    per100: { kcal: s.m[0], p: s.m[1], c: s.m[2], f: s.m[3] },
    units: s.units.map(([name, grams]) => ({ name, grams })),
    defaultUnit: s.def,
    state: s.state ?? 'na',
    confidence: 'estimado',
    source: s.src,
    tags: s.tags ?? [],
    noSuggest: s.noSuggest,
    createdAt: now,
    updatedAt: now
  }));
}

export function seedMeals(): SavedMeal[] {
  return [
    {
      id: 'meal-desayuno', name: 'Desayuno de siempre', meal: 'desayuno',
      items: [
        { foodId: 'seed-marraqueta', qty: 1, unit: 'unidad' },
        { foodId: 'seed-queso-gauda', qty: 2, unit: 'rebanada' },
        { foodId: 'seed-huevo', qty: 2, unit: 'unidad' }
      ]
    },
    {
      id: 'meal-desayuno-2', name: 'Hallulla queso-jamón + 2 huevos', meal: 'desayuno',
      items: [
        { foodId: 'seed-hallulla', qty: 1, unit: 'unidad' },
        { foodId: 'seed-queso-gauda', qty: 1, unit: 'rebanada' },
        { foodId: 'seed-jamon-cerdo', qty: 1, unit: 'rebanada' },
        { foodId: 'seed-huevo', qty: 2, unit: 'unidad' }
      ]
    },
    {
      id: 'meal-snack', name: 'Scoop + 3 huevos', meal: 'snack',
      items: [
        { foodId: 'seed-proteina', qty: 1, unit: 'scoop' },
        { foodId: 'seed-huevo', qty: 3, unit: 'unidad' }
      ]
    },
    {
      id: 'meal-once', name: 'Atún con pan', meal: 'once',
      items: [
        { foodId: 'seed-atun-agua', qty: 1, unit: 'lata' },
        { foodId: 'seed-marraqueta', qty: 1, unit: 'unidad' }
      ]
    },
    {
      id: 'meal-once-2', name: 'Atún con palta (sin pan)', meal: 'once',
      items: [
        { foodId: 'seed-atun-agua', qty: 1, unit: 'lata' },
        { foodId: 'seed-palta', qty: 1, unit: 'porción' }
      ]
    }
  ];
}
