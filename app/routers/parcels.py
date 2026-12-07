from fastapi import APIRouter, Depends, Response
from pydantic import BaseModel, Field
from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from ..access import visible_parcel
from ..db import get_db
from ..models import Parcel, ParcelInput, Simulation, User, iso
from ..security import current_user, require
from ..services.geo import polygon_area_m2, validate_polygon
from ..services.terrain import forget_terrain

router = APIRouter()


class ParcelIn(BaseModel):
    name: str = Field(min_length=1, max_length=160)
    geometry: dict


def parcel_out(p: Parcel) -> dict:
    return {
        "id": p.id,
        "name": p.name,
        "geometry": p.geometry,
        "areaM2": round(p.area_m2, 2),
        "createdAt": iso(p.created_at),
        "ownerId": p.owner_id,
    }


@router.get("/parcels")
def list_parcels(user: User = Depends(current_user), db: Session = Depends(get_db)):
    query = select(Parcel).order_by(Parcel.created_at.desc())
    if user.role == "producer":
        query = query.where(Parcel.owner_id == user.id)
    return [parcel_out(p) for p in db.scalars(query)]


@router.post("/parcels", status_code=201)
def create_parcel(body: ParcelIn, user: User = Depends(require("parcel:write")), db: Session = Depends(get_db)):
    geometry = validate_polygon(body.geometry)
    parcel = Parcel(
        name=body.name.strip(),
        geometry=geometry,
        area_m2=polygon_area_m2(geometry),
        owner_id=user.id,
    )
    db.add(parcel)
    db.commit()
    db.refresh(parcel)
    return parcel_out(parcel)


@router.get("/parcels/{parcel_id}")
def get_parcel(parcel_id: str, user: User = Depends(current_user), db: Session = Depends(get_db)):
    return parcel_out(visible_parcel(db, user, parcel_id))


@router.delete("/parcels/{parcel_id}", status_code=204)
def delete_parcel(parcel_id: str, user: User = Depends(require("parcel:write")), db: Session = Depends(get_db)):
    parcel = visible_parcel(db, user, parcel_id)
    db.execute(delete(Simulation).where(Simulation.parcel_id == parcel.id))
    db.execute(delete(ParcelInput).where(ParcelInput.parcel_id == parcel.id))
    db.delete(parcel)
    db.commit()
    forget_terrain(parcel_id)
    return Response(status_code=204)
