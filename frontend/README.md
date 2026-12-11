# Runoff Frontend

Frontend de la plataforma web para el análisis del escurrimiento superficial.

Stack: React + Vite, MapLibre GL JS, react-three-fiber, Recharts.

## Uso

```bash
npm install
cp .env.example .env
npm run dev
```

Abre http://localhost:5173

## Variables de entorno

- `VITE_API_URL`: URL base del backend.
- `VITE_USE_MOCKS`: `true` para usar datos simulados; `false` cuando el backend esté listo.

## Formatos acordados

- Malla de elevación: JSON
- Rasters continuos: PNG georreferenciado (+ bounds, min y max)
- Vectores: GeoJSON en WGS84

## Funcionalidad

- **Login y roles** (administrador, técnico, analista, productor, consulta). Con mocks hay cuentas demo en la pantalla de login (contraseña `demo123`).
- **Parcelas**: dibujo y edición de polígonos (MapLibre + Terra Draw), listado, detalle y eliminación.
- **Datos de entrada**: formularios de suelo, cobertura y precipitación, con origen medido/estimado.
- **Terreno**: mapa 2D con rasters PNG georreferenciados y leyenda, visor 3D (react-three-fiber) con rotación, zoom, inclinación y exageración vertical, rutas de escurrimiento en 2D y 3D, exportación a PNG.
- **Simulación**: configuración de intensidad y duración, resultados (lámina, volumen, caudal pico), hietograma, mapa de escurrimiento e historial.
- **Riesgo**: mapas de inundación y erosión con umbrales configurables y estadísticas por nivel.
- **Comparación de escenarios**: baja, media y alta, con gráficas y tabla.
- **Reporte**: vista previa e impresión a PDF desde el navegador.

## Mocks

Con `VITE_USE_MOCKS=true` todo funciona sin backend: `src/mocks/` genera un terreno sintético por parcela (malla JSON, rasters PNG, rutas de flujo, SCS-CN) y guarda los datos en `localStorage`.
Para conectar el backend real: `VITE_USE_MOCKS=false` y `VITE_API_URL` con la URL base. Los endpoints esperados están en `src/api/` y en `docs/api-contract/formats.md`.

Rutas: `/login`, `/`, `/parcels`, `/parcels/new`, `/parcels/:id`, `/parcels/:id/simulation`, `/parcels/:id/risk`, `/parcels/:id/comparison`, `/parcels/:id/report`.
