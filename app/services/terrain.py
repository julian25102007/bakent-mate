"""Terreno de la parcela.

MVP: el DEM es sintético y determinista (misma parcela, mismo terreno), igual que el mock del front.
Para usar DEM reales, reemplaza `generate_dem` por una lectura de GeoTIFF (rasterio) recortada al polígono;
el resto del pipeline (pendientes, dirección y acumulación de flujo, rutas) no cambia.
"""

import hashlib
import math

import numpy as np

SIZE = 60
OFFSETS = [(-1, 0), (-1, 1), (0, 1), (1, 1), (1, 0), (1, -1), (0, -1), (-1, -1)]
_cache: dict[str, dict] = {}


def _hash01(text: str) -> float:
    return int.from_bytes(hashlib.sha256(text.encode()).digest()[:8], "big") / 2**64


def generate_dem(parcel_id: str, size: int = SIZE) -> np.ndarray:
    p1, p2, p3 = (_hash01(parcel_id + s) for s in "abc")
    x = np.linspace(0, 1, size)[None, :]
    y = np.linspace(0, 1, size)[:, None]  # fila 0 = norte
    tau = 2 * np.pi
    z = (
        600
        + 40 * (0.6 * (1 - y) + 0.4 * (1 - x))
        + 6 * np.sin(tau * (x * 1.5 + p1)) * np.cos(tau * (y * 1.2 + p2))
        + 3 * np.sin(tau * (x * 3 + y * 2 + p3))
    )
    return np.round(z, 1)


def cell_size_m(west: float, south: float, east: float, north: float, size: int = SIZE) -> tuple[float, float]:
    lat = math.radians((south + north) / 2)
    dx = (east - west) * 111320 * math.cos(lat) / (size - 1)
    dy = (north - south) * 110574 / (size - 1)
    return dx, dy


def slope_deg(z: np.ndarray, dx: float, dy: float) -> np.ndarray:
    dz_dy, dz_dx = np.gradient(z, dy, dx)
    return np.degrees(np.arctan(np.hypot(dz_dx, dz_dy)))


def d8(z: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
    """Dirección de flujo D8 (índice plano del vecino de mayor caída) y acumulación de celdas."""
    h, w = z.shape
    flat = z.ravel()
    direction = np.full(h * w, -1, dtype=np.int64)
    for idx in range(h * w):
        r, c = divmod(idx, w)
        best_drop, best = 0.0, -1
        for dr, dc in OFFSETS:
            rr, cc = r + dr, c + dc
            if 0 <= rr < h and 0 <= cc < w:
                dist = math.sqrt(2) if dr and dc else 1.0
                drop = (flat[idx] - flat[rr * w + cc]) / dist
                if drop > best_drop:
                    best_drop, best = drop, rr * w + cc
        direction[idx] = best

    acc = np.ones(h * w)
    # De mayor a menor elevación: cuando una celda se procesa, ya recibió toda su área aguas arriba.
    for idx in np.argsort(-flat, kind="stable"):
        target = direction[idx]
        if target >= 0:
            acc[target] += acc[idx]
    return direction.reshape(h, w), acc.reshape(h, w)


def terrain_for(parcel_id: str, geometry: dict) -> dict:
    if parcel_id in _cache:
        return _cache[parcel_id]
    from .geo import bounds_of

    west, south, east, north = bounds_of(geometry)
    z = generate_dem(parcel_id)
    dx, dy = cell_size_m(west, south, east, north)
    direction, acc = d8(z)
    bundle = {
        "bounds": [west, south, east, north],
        "z": z,
        "slope": slope_deg(z, dx, dy),
        "dirs": direction,
        "acc": acc,
        "dx": dx,
        "dy": dy,
    }
    _cache[parcel_id] = bundle
    return bundle


def forget_terrain(parcel_id: str) -> None:
    _cache.pop(parcel_id, None)


def flow_paths(terrain: dict, percentile: float = 92) -> dict:
    """Celdas de alta acumulación como LineString desde la celda hacia su vecino de descenso."""
    acc, dirs = terrain["acc"], terrain["dirs"]
    h, w = acc.shape
    west, south, east, north = terrain["bounds"]
    threshold = np.percentile(acc, percentile)

    def lnglat(idx: int) -> list[float]:
        r, c = divmod(idx, w)
        return [round(west + c / (w - 1) * (east - west), 6), round(north - r / (h - 1) * (north - south), 6)]

    features = []
    rows, cols = np.where(acc >= threshold)
    for r, c in zip(rows, cols):
        idx = int(r * w + c)
        target = int(dirs.ravel()[idx])
        if target < 0 or acc[r, c] < 2:
            continue
        features.append(
            {
                "type": "Feature",
                "properties": {"accumulation": int(acc[r, c])},
                "geometry": {"type": "LineString", "coordinates": [lnglat(idx), lnglat(target)]},
            }
        )
    return {"type": "FeatureCollection", "features": features}
