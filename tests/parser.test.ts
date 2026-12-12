import { describe, expect, it } from 'vitest';
import { parseText, splitText } from '../src/lib/parser';
import { seedFoods } from '../src/data/seed';
import { macrosFor } from '../src/lib/nutrition';

const foods = seedFoods(0);
const one = (t: string) => {
  const r = parseText(t, foods);
  return r.map((x) => ({ id: x.food?.id, qty: x.qtyFinal, unit: x.unitFinal, status: x.status }));
};

describe('splitText', () => {
  it('separa por comas, y, con', () => {
    expect(splitText('3 huevos, 1 marraqueta y 150g pollo con 1 scoop proteína')).toEqual([
      '3 huevos', '1 marraqueta', '150 g pollo', '1 scoop proteina'
    ]);
  });
  it('separa por números sin separador', () => {
    expect(splitText('2 huevos 1 pan')).toEqual(['2 huevos', '1 pan']);
  });
  it('decimales con coma', () => {
    expect(splitText('1,5 tazas de arroz, 2 huevos')).toEqual(['1.5 tazas de arroz', '2 huevos']);
  });
});

describe('parseText', () => {
  it('ejemplo del enunciado', () => {
    expect(one('3 huevos, 1 marraqueta, 150 g pollo, 1 scoop proteína')).toEqual([
      { id: 'seed-huevo', qty: 3, unit: 'unidad', status: 'ok' },
      { id: 'seed-marraqueta', qty: 1, unit: 'unidad', status: 'ok' },
      { id: 'seed-pechuga-cocida', qty: 150, unit: 'g', status: 'ok' },
      { id: 'seed-proteina', qty: 1, unit: 'scoop', status: 'ok' }
    ]);
  });
  it('desayuno escrito natural', () => {
    expect(one('una marraqueta con dos rebanadas de queso y 2 huevos duros')).toEqual([
      { id: 'seed-marraqueta', qty: 1, unit: 'unidad', status: 'ok' },
      { id: 'seed-queso-gauda', qty: 2, unit: 'rebanada', status: 'ok' },
      { id: 'seed-huevo', qty: 2, unit: 'unidad', status: 'ok' }
    ]);
  });
  it('queso y una de jamón', () => {
    const r = one('hallulla con 1 lámina de queso y una de jamón');
    expect(r.map((x) => [x.id, x.qty, x.unit])).toEqual([
      ['seed-hallulla', 1, 'unidad'], ['seed-queso-gauda', 1, 'rebanada'], ['seed-jamon-cerdo', 1, 'rebanada']
    ]);
  });
  it('sinónimos chilenos y medias', () => {
    expect(one('pan batido con palta')[0].id).toBe('seed-marraqueta');
    expect(one('media palta')[0]).toEqual({ id: 'seed-palta', qty: 0.5, unit: 'unidad', status: 'ok' });
    expect(one('palta')[0]).toEqual({ id: 'seed-palta', qty: 1, unit: 'porción', status: 'ok' });
  });
  it('crudo vs cocido', () => {
    expect(one('200 g arroz cocido')[0].id).toBe('seed-arroz-cocido');
    expect(one('80 g arroz crudo')[0].id).toBe('seed-arroz-crudo');
    expect(one('arroz')[0].id).toBe('seed-arroz-cocido');
    expect(one('150 g pechuga cruda')[0].id).toBe('seed-pechuga-cruda');
  });
  it('almuerzos típicos', () => {
    expect(one('fideos con salsa').map((x) => x.id)).toEqual(['seed-fideos-cocidos', 'seed-salsa-tomate']);
    expect(one('pollo con puré').map((x) => x.id)).toEqual(['seed-pechuga-cocida', 'seed-pure']);
    expect(one('carne con arroz').map((x) => x.id)).toEqual(['seed-carne-magra', 'seed-arroz-cocido']);
    expect(one('6 nuggets con pure')[0]).toEqual({ id: 'seed-nugget', qty: 6, unit: 'unidad', status: 'ok' });
  });
  it('cantidad al final y kilos', () => {
    expect(one('pollo 150g')[0]).toEqual({ id: 'seed-pechuga-cocida', qty: 150, unit: 'g', status: 'ok' });
    expect(one('pollo, 150 g')[0]).toEqual({ id: 'seed-pechuga-cocida', qty: 150, unit: 'g', status: 'ok' });
    expect(one('1 1/2 taza arroz')[0]).toEqual({ id: 'seed-arroz-cocido', qty: 1.5, unit: 'taza', status: 'ok' });
  });
  it('scoop sin nombre', () => {
    expect(one('1 scoop')[0].id).toBe('seed-proteina');
  });
  it('desconocido', () => {
    expect(one('2 sopaipillas')[0].status).toBe('unknown');
  });
  it('tolera errores de tipeo', () => {
    expect(one('2 marraquetas')[0].id).toBe('seed-marraqueta');
    expect(one('1 maraqueta')[0].id).toBe('seed-marraqueta');
  });
  it('unidad que el alimento no tiene', () => {
    expect(one('2 tazas de huevo')[0].status).toBe('unit');
  });
  it('macros del ejemplo', () => {
    const r = parseText('3 huevos, 1 marraqueta, 150 g pollo, 1 scoop proteína', foods);
    const tot = r.reduce((a, x) => a + macrosFor(x.food!, x.qtyFinal, x.unitFinal).p, 0);
    expect(Math.round(tot)) .toBe(Math.round(18.9 + 8.6 + 46.5 + 26.88));
  });
});
