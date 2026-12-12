# Mis Macros

App personal (PWA) para registrar comida, proteína y peso. 100% gratis: sin cuentas, sin APIs de pago, datos guardados en el celular.

## Qué hace (MVP)

| Función | Dónde |
|---|---|
| Biblioteca de alimentos con macros por 100 g, medidas caseras (unidad, rebanada, taza…), crudo/cocido y confiabilidad (Etiqueta · Open Food Facts · Referencia · Estimado) | Alimentos |
| Escaneo de código de barras → tu biblioteca → Open Food Facts → formulario de etiqueta (por 100 g o por porción) | Registrar / Alimentos → 📷 |
| Registro por texto: “una marraqueta con dos rebanadas de queso y 2 huevos duros”. Entiende sinónimos chilenos, “media palta”, “150g pollo”, “1 1/2 taza arroz”. Si no conoce algo, te pregunta y aprende el sinónimo | Registrar |
| Comidas guardadas en un toque y copiar el día anterior (o solo una comida de ayer) | Registrar / Hoy |
| Anillos de kcal y proteína con colores (verde/amarillo/rojo) y mensaje “te quedan X kcal y te faltan Y g” | Hoy |
| Sugerencias para cerrar el día con alimentos de tu biblioteca, sin pasarte de kcal | Hoy |
| “Cocina cerrada” a la hora que elijas + contador de ayuno | Hoy |
| Peso en ayunas con tendencia (promedio móvil 7 días) y ritmo semanal | Peso |
| Gasto diario estimado (Mifflin-St Jeor × actividad) y meta con ritmo de bajada en % del peso (tope 1%/semana) | Ajustes |
| Respaldo: exportar/importar JSON | Ajustes |

## Stack

React 19 + Vite + TypeScript · Dexie (IndexedDB) · vite-plugin-pwa (offline) · BarcodeDetector nativo / ZXing · Recharts · GitHub Pages.

## Estructura

```
src/
  main.tsx, App.tsx, hooks.ts, db.ts, types.ts, styles.css
  data/seed.ts            biblioteca inicial (valores ESTIMADOS)
  lib/parser.ts           registro por texto
  lib/suggest.ts          sugerencias para cerrar el día
  lib/targets.ts          gasto y meta de calorías
  lib/trend.ts            promedio móvil del peso
  lib/off.ts              Open Food Facts
  lib/day.ts, nutrition.ts, normalize.ts, actions.ts, backup.ts, id.ts
  components/             anillos, hojas, buscador, formulario, escáner…
  screens/                Hoy, Registrar, Alimentos, Peso, Ajustes
tests/                    pruebas (npm test)
.github/workflows/deploy.yml   publica en GitHub Pages en cada push
```

## Probar en tu PC (Windows)

1. Descomprime la carpeta, por ejemplo en `C:\proyectos\mis-macros`.
2. Abre PowerShell en esa carpeta (en el Explorador: clic derecho → “Abrir en Terminal”).
3. Ejecuta:
   ```powershell
   npm install
   npm test
   npm run dev
   ```
4. Abre http://localhost:5173 en el navegador. La cámara solo funciona en `localhost` o con HTTPS: para escanear con el celular, usa la versión publicada.

## Publicar gratis en GitHub Pages

1. En GitHub crea un repositorio nuevo llamado `mis-macros`.
   - Debe ser **público**: con la cuenta gratuita, GitHub Pages solo funciona con repos públicos. Lo público es el **código**; tus datos (comidas, peso) **nunca** se suben, viven solo en tu celular.
   - No marques “Add a README”.
2. En PowerShell, dentro de la carpeta del proyecto:
   ```powershell
   git init
   git add .
   git commit -m "Mis Macros MVP"
   git branch -M main
   git remote add origin https://github.com/TU_USUARIO/mis-macros.git
   git push -u origin main
   ```
3. En GitHub, ve a tu repo → **Settings** → **Pages** → en “Build and deployment / Source” elige **GitHub Actions**.
4. Ve a la pestaña **Actions**: verás “Publicar en GitHub Pages” corriendo (prueba, compila y publica, ~1–2 min). Si ya había fallado antes de que activaras Pages, ábrelo y presiona **Re-run all jobs**.
5. Tu app queda en: `https://TU_USUARIO.github.io/mis-macros/`

## Instalar en tu Android

1. Abre esa URL en **Chrome** del celular.
2. Menú ⋮ → **Instalar app** (o “Agregar a pantalla principal”).
3. Ábrela desde el ícono: funciona sin internet. El escaneo necesita conexión solo para productos nuevos; los que ya guardaste se reconocen sin red.
4. La primera vez que escanees, acepta el permiso de cámara.

## Actualizar la app

Cambias el código → `git add . ; git commit -m "cambio" ; git push`. GitHub la vuelve a publicar sola y el celular toma la versión nueva la próxima vez que abras la app (a veces hay que cerrarla y abrirla 2 veces).

## Respaldo (importante)

Los datos viven en el almacenamiento del navegador del celular. Si borras los datos de Chrome o desinstalas la app, se pierden. En **Ajustes → Exportar** descargas un JSON: guárdalo en Drive cada una o dos semanas. **Importar** lo restaura (reemplaza todo).

## Precisión de los datos

- Los alimentos iniciales están marcados **Estimado** (USDA FoodData Central y promedios de etiquetas/tablas chilenas). Cuando tengas el producto, ábrelo en Alimentos, corrige con la etiqueta y cambia la confiabilidad a **Etiqueta**.
- Prioridad de confianza: Etiqueta > Open Food Facts > Referencia > Estimado.
- El formulario avisa si las kcal no calzan con 4·P + 4·C + 9·G (error de tipeo típico).
- Crudo vs cocido: el arroz, los fideos, el pollo y la carne molida existen en las dos versiones. Si no escribes “crudo”, se asume **cocido** (lo que pesas en el plato).

## Costos y límites (verificados dic-2026)

- GitHub Pages: gratis; 1 GB por sitio y ~100 GB/mes de transferencia (la app pesa ~1,3 MB).
- Open Food Facts: gratis y sin clave. Búsquedas por texto limitadas a 10/min; las consultas por código de barras tienen un límite mucho mayor. Uso personal: sin problema.
- Sin Firebase ni servidores: costo $0 permanente.
