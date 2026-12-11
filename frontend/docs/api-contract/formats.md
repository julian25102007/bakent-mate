# Contrato de formatos y endpoints (propuesta del frontend)

Todas las coordenadas en WGS84 (EPSG:4326). `bounds` = `[oeste, sur, este, norte]`.

## Formatos

**Malla de elevación (JSON)** — filas de norte a sur, columnas de oeste a este; `null` = sin dato; elevación en metros.
```json
{ "width": 60, "height": 60, "bounds": [-93.2, 16.7, -93.19, 16.71], "crs": "EPSG:4326",
  "resolutionM": 10, "min": 600.0, "max": 640.5, "values": [600.1, 600.4] }
```

**Raster (PNG georreferenciado ya coloreado + metadatos)** — el frontend dibuja la leyenda con `min`/`max` y su escala de color.
```json
{ "variable": "runoff", "unit": "mm", "url": "/simulations/123/rasters/runoff.png",
  "bounds": [-93.2, 16.7, -93.19, 16.71], "min": 0, "max": 48.5 }
```
Variables: `elevation`, `slope`, `runoff`, `risk` (niveles 1 bajo, 2 medio, 3 alto).

**Vectores**: GeoJSON (parcelas como `Polygon`, rutas de flujo como `LineString`).

## Endpoints usados por `src/api/`

| Método | Ruta | Descripción |
|---|---|---|
| POST | `/auth/login` | `{ token, user: { id, name, email, role } }` |
| GET/POST | `/parcels` | Listar / crear (`{ name, geometry }`) |
| GET/DELETE | `/parcels/:id` | Detalle (`id, name, geometry, areaM2`) / eliminar |
| GET/PUT | `/parcels/:id/soil` | `{ texture, hydroGroup, infiltrationMmH, source }` |
| GET/PUT | `/parcels/:id/land-cover` | `{ type, cn, source }` |
| GET/PUT | `/parcels/:id/rainfall` | `{ totalMm, durationMin, returnPeriodYears, source }` |
| GET | `/parcels/:id/mesh` | Malla de elevación |
| GET | `/parcels/:id/rasters/:variable` | Raster de `elevation` o `slope` |
| GET | `/parcels/:id/flow-paths` | GeoJSON de rutas de escurrimiento |
| GET/POST | `/parcels/:id/simulations` | Historial / lanzar (`{ intensityMmH, durationMin }`) |
| POST | `/parcels/:id/scenarios/compare` | `{ scenarios: [{ label, intensityMmH, durationMin }] }` |
| GET | `/simulations/:id/rasters/runoff` | Raster de escurrimiento |
| GET | `/simulations/:id/risk?type=flood\|erosion&medium=&high=` | `{ raster, stats: [{ level, percent, areaHa }] }` |

`source` es `measured` o `estimated` (RF-06). `role` es `admin`, `technician`, `analyst`, `producer` o `viewer`.
