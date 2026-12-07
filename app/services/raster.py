import io

import numpy as np
from PIL import Image

# Escala tipo viridis para variables continuas.
VIRIDIS = np.array([[68, 1, 84], [59, 82, 139], [33, 145, 140], [94, 201, 98], [253, 231, 37]], dtype=float)
# Niveles de riesgo: 1 bajo, 2 medio, 3 alto.
RISK_PALETTE = np.array([[99, 180, 90], [250, 190, 60], [200, 50, 40]], dtype=np.uint8)


def _to_png(rgb: np.ndarray) -> bytes:
    alpha = np.full(rgb.shape[:2], 255, dtype=np.uint8)
    buf = io.BytesIO()
    Image.fromarray(np.dstack([rgb.astype(np.uint8), alpha]), "RGBA").save(buf, format="PNG")
    return buf.getvalue()


def continuous_png(values: np.ndarray, vmin: float, vmax: float) -> bytes:
    span = vmax - vmin
    v = np.zeros_like(values) if span <= 0 else np.clip((values - vmin) / span, 0, 1)
    stops = np.linspace(0, 1, len(VIRIDIS))
    rgb = np.stack([np.interp(v, stops, VIRIDIS[:, i]) for i in range(3)], axis=-1)
    return _to_png(rgb)


def risk_png(levels: np.ndarray) -> bytes:
    return _to_png(RISK_PALETTE[levels.astype(int) - 1])
