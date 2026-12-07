from fastapi import APIRouter, Depends, HTTPException, Response
from sqlalchemy.orm import Session

from ..access import visible_parcel
from ..config import PUBLIC_API_URL
from ..db import get_db
from ..models import Parcel, User
from ..security import current_user
from ..services.raster import continuous_png
from ..services.terrain import flow_paths, terrain_for

router = APIRouter()
VARIABLES = {"elevation": ("z", "m"), "slope": ("slope", "°")}


def _load(db: Session, user: User, parcel_id: str) -> tuple[Parcel, dict]:
    parcel = visible_parcel(db, user, parcel_id)
    return parcel, terrain_for(parcel.id, parcel.geometry)


def _grid(terrain: dict, variable: str):
    if variable not in VARIABLES:
        raise HTTPException(404, "Variable no disponible")
    key, unit = VARIABLES[variable]
    return terrain[key], unit


@router.get("/parcels/{parcel_id}/mesh")
def get_mesh(parcel_id: str, user: User = Depends(current_user), db: Session = Depends(get_db)):
    _, t = _load(db, user, parcel_id)
    z = t["z"]
    h, w = z.shape
    return {
        "width": w,
        "height": h,
        "bounds": t["bounds"],
        "crs": "EPSG:4326",
        "resolutionM": round(max(t["dx"], t["dy"]), 1),
        "min": round(float(z.min()), 1),
        "max": round(float(z.max()), 1),
        "values": [round(float(v), 1) for v in z.ravel()],
    }


@router.get("/parcels/{parcel_id}/rasters/{variable}")
def get_raster_info(parcel_id: str, variable: str, user: User = Depends(current_user), db: Session = Depends(get_db)):
    _, t = _load(db, user, parcel_id)
    grid, unit = _grid(t, variable)
    return {
        "variable": variable,
        "unit": unit,
        "url": f"{PUBLIC_API_URL}/parcels/{parcel_id}/rasters/{variable}/image.png",
        "bounds": t["bounds"],
        "min": round(float(grid.min()), 2),
        "max": round(float(grid.max()), 2),
    }


# La imagen la pide MapLibre sin cabecera Authorization; el ID es un UUID no adivinable.
# Producción: reemplazar por URLs firmadas de corta duración.
@router.get("/parcels/{parcel_id}/rasters/{variable}/image.png")
def get_raster_image(parcel_id: str, variable: str, db: Session = Depends(get_db)):
    parcel = db.get(Parcel, parcel_id)
    if parcel is None:
        raise HTTPException(404, "Parcela no encontrada")
    grid, _ = _grid(terrain_for(parcel.id, parcel.geometry), variable)
    png = continuous_png(grid, float(grid.min()), float(grid.max()))
    return Response(content=png, media_type="image/png")


@router.get("/parcels/{parcel_id}/flow-paths")
def get_flow_paths(parcel_id: str, user: User = Depends(current_user), db: Session = Depends(get_db)):
    _, t = _load(db, user, parcel_id)
    return flow_paths(t)
