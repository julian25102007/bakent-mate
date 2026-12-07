import numpy as np


def _norm(a: np.ndarray) -> np.ndarray:
    lo, hi = float(a.min()), float(a.max())
    return (a - lo) / (hi - lo) if hi > lo else np.zeros_like(a)


def risk_levels(terrain: dict, kind: str, medium: float, high: float) -> np.ndarray:
    """Índice 0-1 por celda y clasificación en 1 (bajo), 2 (medio) y 3 (alto).

    erosión: domina la pendiente. inundación: domina la acumulación y las zonas bajas.
    """
    slope = _norm(terrain["slope"])
    accum = _norm(np.log1p(terrain["acc"]))
    low_ground = 1 - _norm(terrain["z"])
    index = 0.75 * slope + 0.25 * accum if kind == "erosion" else 0.6 * accum + 0.4 * low_ground
    return np.where(index >= high, 3, np.where(index >= medium, 2, 1))


def risk_stats(levels: np.ndarray, area_ha: float) -> list[dict]:
    total = levels.size
    out = []
    for lvl, name in ((1, "low"), (2, "medium"), (3, "high")):
        pct = float((levels == lvl).sum() / total * 100)
        out.append({"level": name, "percent": round(pct, 1), "areaHa": round(area_ha * pct / 100, 2)})
    return out


def runoff_grid(terrain: dict, runoff_mm: float) -> np.ndarray:
    """Escurrimiento espacial: más en pendientes y zonas de acumulación."""
    factor = 0.5 + 0.5 * _norm(terrain["slope"]) + 0.3 * _norm(np.log1p(terrain["acc"]))
    return runoff_mm * factor
