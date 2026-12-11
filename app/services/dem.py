"""DEM reales: descarga desde OpenTopography, validación de GeoTIFF cargados y remuestreo a la malla de la parcela."""

import math
import os

import numpy as np

from ..config import (
    DEM_MAX_GRID,
    DEM_MIN_GRID,
    DEM_PROVIDER,
    OPENTOPOGRAPHY_API_KEY,
    OPENTOPOGRAPHY_URL,
)
from .external import ExternalError, request

DEM_TYPES = {"COP30", "COP90", "NASADEM", "SRTMGL1", "SRTMGL1_E", "SRTMGL3", "AW3D30", "AW3D30_E", "SRTM15Plus"}
# Margen alrededor de la parcela (grados, ~200 m) para calcular bien las pendientes en el borde.
PAD_DEG = 0.002


def fetch_opentopography(bounds: list[float], demtype: str) -> bytes:
    if not OPENTOPOGRAPHY_API_KEY:
        raise ExternalError(
            "Falta OPENTOPOGRAPHY_API_KEY. Solicita una clave gratuita en opentopography.org y defínela en el .env, "
            "o carga un GeoTIFF propio con POST /parcels/{id}/dem."
        )
    if demtype not in DEM_TYPES:
        raise ExternalError(f"Tipo de DEM no soportado: {demtype}")
    west, south, east, north = bounds
    params = {
        "demtype": demtype,
        "south": round(south - PAD_DEG, 6),
        "north": round(north + PAD_DEG, 6),
        "west": round(west - PAD_DEG, 6),
        "east": round(east + PAD_DEG, 6),
        "outputFormat": "GTiff",
        "API_Key": OPENTOPOGRAPHY_API_KEY,
    }
    r = request("GET", OPENTOPOGRAPHY_URL, provider="OpenTopography", params=params)
    if r.status_code != 200 or not r.content[:4] in (b"II*\x00", b"MM\x00*", b"II+\x00", b"MM\x00+"):
        raise ExternalError(f"OpenTopography respondió {r.status_code}: {r.text[:300]}")
    return r.content


COPERNICUS_BASE = "https://copernicus-dem-30m.s3.amazonaws.com"
MAX_COPERNICUS_TILES = 9


def _copernicus_name(lat: int, lon: int) -> str:
    """Nombre de la tesela de 1°x1° cuyo vértice suroeste es (lat, lon)."""
    ns = "N" if lat >= 0 else "S"
    ew = "E" if lon >= 0 else "W"
    return f"Copernicus_DSM_COG_10_{ns}{abs(lat):02d}_00_{ew}{abs(lon):03d}_00_DEM"


def fetch_copernicus(bounds: list[float]) -> bytes:
    """Mosaico del Copernicus DEM 30 m del bucket público de AWS (sin clave). Devuelve un GeoTIFF en bytes."""
    os.environ.setdefault("CPL_VSIL_CURL_ALLOWED_EXTENSIONS", ".tif")
    import rasterio
    from rasterio.errors import RasterioIOError
    from rasterio.io import MemoryFile
    from rasterio.merge import merge

    west, south, east, north = bounds
    w, s = west - PAD_DEG, south - PAD_DEG
    e, n = east + PAD_DEG, north + PAD_DEG
    tiles = [(la, lo) for la in range(math.floor(s), math.ceil(n)) for lo in range(math.floor(w), math.ceil(e))]
    if len(tiles) > MAX_COPERNICUS_TILES:
        raise ExternalError("La parcela cubre demasiadas teselas de Copernicus; reduce su tamaño")
    datasets = []
    try:
        for la, lo in tiles:
            name = _copernicus_name(la, lo)
            try:
                datasets.append(rasterio.open(f"/vsicurl/{COPERNICUS_BASE}/{name}/{name}.tif"))
            except RasterioIOError:
                continue  # Las teselas sobre el mar no existen en el bucket.
        if not datasets:
            raise ExternalError("Copernicus DEM no tiene datos para esta zona")
        mosaic, transform = merge(datasets, bounds=(w, s, e, n), nodata=datasets[0].nodata)
        profile = datasets[0].profile
        profile.update(driver="GTiff", height=mosaic.shape[1], width=mosaic.shape[2],
                       transform=transform, count=mosaic.shape[0], compress="deflate")
        for key in ("blockxsize", "blockysize", "tiled"):
            profile.pop(key, None)
        with MemoryFile() as mem:
            with mem.open(**profile) as out:
                out.write(mosaic)
            return mem.read()
    except RasterioIOError as exc:
        raise ExternalError(f"No se pudo leer Copernicus DEM: {exc}")
    finally:
        for ds in datasets:
            ds.close()


def provider_info(demtype: str) -> tuple[str, str]:
    """(origen, dataset) que se guarda con el DEM según el proveedor activo."""
    if DEM_PROVIDER == "copernicus":
        return "copernicus", "COP30"
    return "opentopography", demtype


def fetch_dem_raster(bounds: list[float], demtype: str) -> bytes:
    """Descarga el DEM del proveedor activo (DEM_PROVIDER)."""
    if DEM_PROVIDER == "copernicus":
        return fetch_copernicus(bounds)
    return fetch_opentopography(bounds, demtype)


def inspect_geotiff(path) -> dict:
    """Valida el GeoTIFF y devuelve metadatos: CRS, límites en WGS84, resolución en metros."""
    import rasterio
    from rasterio.errors import RasterioIOError
    from rasterio.warp import transform_bounds

    try:
        with rasterio.open(path) as ds:
            if ds.crs is None:
                raise ExternalError("El GeoTIFF no tiene sistema de referencia (CRS)")
            if ds.count < 1:
                raise ExternalError("El GeoTIFF no tiene bandas")
            west, south, east, north = transform_bounds(ds.crs, "EPSG:4326", *ds.bounds, densify_pts=21)
            if ds.crs.is_geographic:
                lat = math.radians((south + north) / 2)
                res_m = max(abs(ds.res[0]) * 111320 * math.cos(lat), abs(ds.res[1]) * 110574)
            else:
                res_m = max(abs(ds.res[0]), abs(ds.res[1])) * (ds.crs.linear_units_factor[1] if ds.crs.linear_units_factor else 1)
            return {
                "crs": ds.crs.to_string(),
                "bounds": [west, south, east, north],
                "resolution_m": round(float(res_m), 2),
                "width": ds.width,
                "height": ds.height,
            }
    except RasterioIOError as exc:
        raise ExternalError(f"El archivo no es un GeoTIFF válido: {exc}")


def covers(dem_bounds: list[float], parcel_bounds: list[float], tol: float = 1e-6) -> bool:
    w, s, e, n = dem_bounds
    pw, ps, pe, pn = parcel_bounds
    return w <= pw + tol and s <= ps + tol and e >= pe - tol and n >= pn - tol


def grid_shape(bounds: list[float], resolution_m: float) -> tuple[int, int]:
    """Tamaño de malla: resolución nativa, acotada entre DEM_MIN_GRID y DEM_MAX_GRID celdas por lado."""
    west, south, east, north = bounds
    lat = math.radians((south + north) / 2)
    width_m = max((east - west) * 111320 * math.cos(lat), 1.0)
    height_m = max((north - south) * 110574, 1.0)
    cell = max(resolution_m, max(width_m, height_m) / (DEM_MAX_GRID - 1))
    cell = min(cell, min(width_m, height_m) / (DEM_MIN_GRID - 1))
    w = int(min(DEM_MAX_GRID, max(DEM_MIN_GRID, round(width_m / cell) + 1)))
    h = int(min(DEM_MAX_GRID, max(DEM_MIN_GRID, round(height_m / cell) + 1)))
    return h, w


def grid_transform(bounds: list[float], shape: tuple[int, int]):
    """Malla con centros de celda en los bordes de la parcela (misma convención que el DEM sintético)."""
    from rasterio.transform import from_origin

    west, south, east, north = bounds
    h, w = shape
    dx = (east - west) / (w - 1)
    dy = (north - south) / (h - 1)
    return from_origin(west - dx / 2, north + dy / 2, dx, dy)


def read_to_grid(path, bounds: list[float], shape: tuple[int, int]) -> np.ndarray:
    """Remuestrea (bilineal) el DEM a la malla de la parcela en EPSG:4326."""
    import rasterio
    from rasterio.warp import Resampling, reproject

    dst = np.full(shape, np.nan, dtype="float64")
    with rasterio.open(path) as ds:
        src = ds.read(1, masked=True).astype("float64").filled(np.nan)
        reproject(
            source=src,
            destination=dst,
            src_transform=ds.transform,
            src_crs=ds.crs,
            src_nodata=np.nan,
            dst_transform=grid_transform(bounds, shape),
            dst_crs="EPSG:4326",
            dst_nodata=np.nan,
            resampling=Resampling.bilinear,
        )
    missing = np.isnan(dst)
    if missing.mean() > 0.2:
        raise ExternalError("El DEM no cubre la parcela o tiene demasiadas celdas sin dato")
    if missing.any():
        dst = _fill_nan(dst)
    return dst


def _fill_nan(a: np.ndarray) -> np.ndarray:
    """Rellena huecos pequeños con el promedio de vecinos, iterando hacia adentro."""
    a = a.copy()
    for _ in range(max(a.shape)):
        missing = np.isnan(a)
        if not missing.any():
            break
        padded = np.pad(a, 1, constant_values=np.nan)
        stack = np.stack([padded[1 + dr : 1 + dr + a.shape[0], 1 + dc : 1 + dc + a.shape[1]]
                          for dr in (-1, 0, 1) for dc in (-1, 0, 1) if dr or dc])
        with np.errstate(invalid="ignore"):
            mean = np.nanmean(stack, axis=0)
        a[missing] = mean[missing]
    return a


def sample(path, lng: float, lat: float) -> float | None:
    import rasterio
    from rasterio.warp import transform

    with rasterio.open(path) as ds:
        xs, ys = transform("EPSG:4326", ds.crs, [lng], [lat])
        row, col = ds.index(xs[0], ys[0])
        if not (0 <= row < ds.height and 0 <= col < ds.width):
            return None
        value = next(ds.sample([(xs[0], ys[0])], masked=True))[0]
        return None if np.ma.is_masked(value) else round(float(value), 2)
