from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Query, Response
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..access import visible_parcel
from ..config import PUBLIC_API_URL
from ..db import get_db
from ..models import Parcel, Simulation, User, iso, new_id
from ..routers.inputs import get_inputs
from ..security import current_user, require
from ..services.hydrology import simulate
from ..services.raster import continuous_png, risk_png
from ..services.risk import risk_levels, risk_stats, runoff_grid
from ..services.terrain import terrain_for

router = APIRouter()


class RunIn(BaseModel):
    intensityMmH: float = Field(gt=0, le=500)
    durationMin: float = Field(gt=0, le=10080)


class ScenarioIn(RunIn):
    label: str = Field(min_length=1, max_length=60)


class CompareIn(BaseModel):
    scenarios: list[ScenarioIn] = Field(min_length=1, max_length=10)


def sim_out(s: Simulation) -> dict:
    return {
        "id": s.id,
        "parcelId": s.parcel_id,
        "createdAt": iso(s.created_at),
        "params": s.params,
        "stats": s.stats,
        "hyetograph": s.hyetograph,
    }


def _cn(db: Session, parcel_id: str) -> float:
    return get_inputs(db, parcel_id)["landCover"]["cn"]


def _sim_with_parcel(db: Session, user: User, simulation_id: str) -> tuple[Simulation, Parcel]:
    sim = db.get(Simulation, simulation_id)
    if sim is None:
        raise HTTPException(404, "Simulación no encontrada")
    return sim, visible_parcel(db, user, sim.parcel_id)


@router.post("/parcels/{parcel_id}/simulations", status_code=201)
def run_simulation(
    parcel_id: str,
    body: RunIn,
    user: User = Depends(require("simulate")),
    db: Session = Depends(get_db),
):
    parcel = visible_parcel(db, user, parcel_id)
    result = simulate(parcel.area_m2, _cn(db, parcel.id), body.intensityMmH, body.durationMin)
    sim = Simulation(
        id=new_id(),
        parcel_id=parcel.id,
        params=result["params"],
        stats=result["stats"],
        hyetograph=result["hyetograph"],
        created_by=user.id,
    )
    db.add(sim)
    db.commit()
    db.refresh(sim)
    return sim_out(sim)


@router.get("/parcels/{parcel_id}/simulations")
def list_simulations(parcel_id: str, user: User = Depends(current_user), db: Session = Depends(get_db)):
    parcel = visible_parcel(db, user, parcel_id)
    query = select(Simulation).where(Simulation.parcel_id == parcel.id).order_by(Simulation.created_at.desc())
    return [sim_out(s) for s in db.scalars(query)]


@router.post("/parcels/{parcel_id}/scenarios/compare")
def compare_scenarios(
    parcel_id: str,
    body: CompareIn,
    user: User = Depends(require("simulate")),
    db: Session = Depends(get_db),
):
    parcel = visible_parcel(db, user, parcel_id)
    cn = _cn(db, parcel.id)
    results = []
    for sc in body.scenarios:
        r = simulate(parcel.area_m2, cn, sc.intensityMmH, sc.durationMin)
        results.append({"label": sc.label, "params": r["params"], "stats": r["stats"]})
    return results


@router.get("/simulations/{simulation_id}")
def get_simulation(simulation_id: str, user: User = Depends(current_user), db: Session = Depends(get_db)):
    sim, _ = _sim_with_parcel(db, user, simulation_id)
    return sim_out(sim)


def _runoff_terrain(db: Session, simulation_id: str, user: User):
    sim, parcel = _sim_with_parcel(db, user, simulation_id)
    return sim, parcel, terrain_for(parcel.id, parcel.geometry)


@router.get("/simulations/{simulation_id}/rasters/runoff")
def get_runoff_info(simulation_id: str, user: User = Depends(current_user), db: Session = Depends(get_db)):
    sim, _, t = _runoff_terrain(db, simulation_id, user)
    grid = runoff_grid(t, sim.stats["runoffMm"])
    return {
        "variable": "runoff",
        "unit": "mm",
        "url": f"{PUBLIC_API_URL}/simulations/{simulation_id}/rasters/runoff/image.png",
        "bounds": t["bounds"],
        "min": round(float(grid.min()), 2),
        "max": round(float(grid.max()), 2),
    }


@router.get("/simulations/{simulation_id}/rasters/runoff/image.png")
def get_runoff_image(simulation_id: str, db: Session = Depends(get_db)):
    sim = db.get(Simulation, simulation_id)
    if sim is None:
        raise HTTPException(404, "Simulación no encontrada")
    parcel = db.get(Parcel, sim.parcel_id)
    grid = runoff_grid(terrain_for(parcel.id, parcel.geometry), sim.stats["runoffMm"])
    return Response(content=continuous_png(grid, float(grid.min()), float(grid.max())), media_type="image/png")


def _risk_params(
    type: Literal["flood", "erosion"] = Query(...),
    medium: float = Query(..., ge=0, le=1),
    high: float = Query(..., ge=0, le=1),
):
    if medium > high:
        raise HTTPException(422, "El umbral medio no puede ser mayor que el alto")
    return type, medium, high


@router.get("/simulations/{simulation_id}/risk")
def get_risk(
    simulation_id: str,
    params=Depends(_risk_params),
    user: User = Depends(current_user),
    db: Session = Depends(get_db),
):
    kind, medium, high = params
    sim, parcel, t = _runoff_terrain(db, simulation_id, user)
    levels = risk_levels(t, kind, medium, high)
    query = f"?type={kind}&medium={medium}&high={high}"
    area_ha = parcel.area_m2 / 10000
    return {
        "raster": {
            "variable": "risk",
            "unit": "nivel",
            "url": f"{PUBLIC_API_URL}/simulations/{simulation_id}/risk/image.png{query}",
            "bounds": t["bounds"],
            "min": 1,
            "max": 3,
        },
        "stats": risk_stats(levels, area_ha),
    }


@router.get("/simulations/{simulation_id}/risk/image.png")
def get_risk_image(
    simulation_id: str,
    params=Depends(_risk_params),
    db: Session = Depends(get_db),
):
    kind, medium, high = params
    sim = db.get(Simulation, simulation_id)
    if sim is None:
        raise HTTPException(404, "Simulación no encontrada")
    parcel = db.get(Parcel, sim.parcel_id)
    levels = risk_levels(terrain_for(parcel.id, parcel.geometry), kind, medium, high)
    return Response(content=risk_png(levels), media_type="image/png")
