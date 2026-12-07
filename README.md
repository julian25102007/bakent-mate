# Runoff Backend

API del análisis de escurrimiento superficial. Sirve al frontend `runoff-frontend` con el contrato de `docs/api-contract/formats.md`.

Stack: FastAPI, SQLAlchemy (SQLite en desarrollo, PostgreSQL en producción), JWT, NumPy y Pillow.

## Arranque

```bash
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env            # opcional: ajusta SECRET_KEY antes de producción
uvicorn app.main:app --reload --port 8000
```

- Documentación interactiva: http://localhost:8000/api/docs
- Los usuarios demo se crean al arrancar (contraseña `demo123`):

| Correo | Rol |
|---|---|
| admin@demo.mx | admin |
| tecnico@demo.mx | technician |
| analista@demo.mx | analyst |
| productor@demo.mx | producer |
| consulta@demo.mx | viewer |

Para conectar el frontend: en `runoff-frontend/.env` pon `VITE_USE_MOCKS=false` y `VITE_API_URL=http://localhost:8000/api`.

## Pruebas

```bash
pytest -q
```

Cubren login y roles, permisos, aislamiento de parcelas por productor, validación de geometrías y entradas, el cálculo SCS-CN, el terreno, los rásters PNG, el riesgo y el borrado en cascada.

## Endpoints

Todos bajo `/api`. Salvo las imágenes PNG, requieren `Authorization: Bearer <token>`.

| Método | Ruta | Uso en el front |
|---|---|---|
| POST | `/auth/login` | Inicio de sesión |
| GET/POST | `/parcels` | Listar / crear parcela |
| GET/DELETE | `/parcels/{id}` | Detalle / eliminar |
| GET/PUT | `/parcels/{id}/soil` | Suelo |
| GET/PUT | `/parcels/{id}/land-cover` | Cobertura (CN) |
| GET/PUT | `/parcels/{id}/rainfall` | Precipitación de diseño |
| GET | `/parcels/{id}/mesh` | Malla de elevación (JSON) |
| GET | `/parcels/{id}/rasters/{elevation\|slope}` | Metadatos del raster |
| GET | `/parcels/{id}/rasters/{variable}/image.png` | Imagen PNG (la usa MapLibre) |
| GET | `/parcels/{id}/flow-paths` | Rutas de escurrimiento (GeoJSON) |
| GET/POST | `/parcels/{id}/simulations` | Historial / ejecutar simulación |
| POST | `/parcels/{id}/scenarios/compare` | Comparación de escenarios |
| GET | `/simulations/{id}/rasters/runoff` | Metadatos del raster de escurrimiento |
| GET | `/simulations/{id}/rasters/runoff/image.png` | Imagen PNG |
| GET | `/simulations/{id}/risk?type=flood\|erosion&medium=&high=` | Estadísticas y raster de riesgo |
| GET | `/simulations/{id}/risk/image.png?...` | Imagen PNG de riesgo |
| GET | `/health` | Estado del servicio (`/api/health`) |

## Permisos

Igual que `src/utils/roles.js`:

| Rol | Crear/editar parcelas y entradas | Simular |
|---|:-:|:-:|
| admin, technician | sí | sí |
| analyst | no | sí |
| producer | sí (solo sus parcelas) | no |
| viewer | no | no |

Un productor solo ve sus propias parcelas; para las ajenas responde 404.

## Cálculo

- **Escurrimiento:** SCS-CN, `S = 25400/CN − 254`, `Ia = 0.2·S`, `Q = (P − Ia)² / (P + 0.8·S)`.
- **Caudal pico:** método racional, `Q = C·i·A / 360` (m³/s, i en mm/h, A en ha).
- **Hietograma:** distribución de la lluvia con pico en la primera mitad, con escurrimiento acumulado por intervalo.
- **Terreno:** pendientes por diferencias finitas en metros, dirección de flujo D8 y acumulación de celdas.
- **Riesgo:** índice 0-1 por celda. Erosión pondera la pendiente; inundación pondera la acumulación y las zonas bajas. Los umbrales `medium` y `high` separan los niveles 1, 2 y 3.

Todos los resultados se marcan como `estimated` en el front; los datos de lluvia capturados se marcan como `measured`.

## Limitaciones del MVP

1. **DEM sintético.** El terreno se genera de forma determinista a partir del ID de la parcela, igual que el mock del front. La carga de DEM reales (GeoTIFF, con rasterio) está pendiente; `generate_dem` en `app/services/terrain.py` es el punto de cambio.
2. **Imágenes sin token.** MapLibre pide las imágenes PNG sin cabecera `Authorization`, así que esas rutas son públicas pero requieren el UUID. Para producción conviene cambiarlas por URLs firmadas de corta duración.
3. **Sin PostGIS todavía.** Las geometrías se guardan como JSON y el área se calcula en Python. Al pasar a PostgreSQL, conviene usar columnas espaciales e índices GiST.
4. **Cálculos síncronos.** Las simulaciones se resuelven en la misma petición. Son rápidas con el DEM sintético; con DEM reales habrá que moverlas a una cola de trabajos (Celery o RQ), como se describe en el documento de arquitectura.
5. **Sin historial de cambios ni respaldos** (RF-03.10, RF-11.5 a RF-11.7). Quedan fuera de esta versión.
6. **Clave de desarrollo.** Cambia `SECRET_KEY` y `DEMO_PASSWORD` en cualquier entorno compartido, y define `SEED_DEMO_USERS=false` en producción.
