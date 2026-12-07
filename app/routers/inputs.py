from typing import Literal

from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..access import visible_parcel
from ..db import get_db
from ..models import ParcelInput, User
from ..security import current_user, require

router = APIRouter()

Source = Literal["measured", "estimated"]
SOIL_TEXTURES = Literal["Arenoso", "Franco arenoso", "Franco", "Franco arcilloso", "Arcilloso"]


class SoilIn(BaseModel):
    texture: SOIL_TEXTURES
    hydroGroup: Literal["A", "B", "C", "D"]
    infiltrationMmH: float = Field(ge=0, le=200)
    source: Source


class LandCoverIn(BaseModel):
    type: str = Field(min_length=1, max_length=80)
    cn: int = Field(ge=30, le=100)
    source: Source


class RainfallIn(BaseModel):
    totalMm: float = Field(ge=0, le=2000)
    durationMin: float = Field(gt=0, le=10080)
    returnPeriodYears: int = Field(ge=1, le=1000)
    source: Source


DEFAULTS = {
    "soil": {"texture": "Franco", "hydroGroup": "B", "infiltrationMmH": 15, "source": "estimated"},
    "landCover": {"type": "Cultivo en hileras", "cn": 81, "source": "estimated"},
    "rainfall": {"totalMm": 60, "durationMin": 120, "returnPeriodYears": 10, "source": "estimated"},
}
MODELS = {"soil": SoilIn, "landCover": LandCoverIn, "rainfall": RainfallIn}


def get_inputs(db: Session, parcel_id: str) -> dict:
    """Entradas de la parcela con valores por defecto para lo que aún no se ha guardado."""
    stored = {r.section: r.data for r in db.scalars(select(ParcelInput).where(ParcelInput.parcel_id == parcel_id))}
    return {section: {**DEFAULTS[section], **stored.get(section, {})} for section in DEFAULTS}


def _make_get(section: str):
    def handler(parcel_id: str, user: User = Depends(current_user), db: Session = Depends(get_db)):
        visible_parcel(db, user, parcel_id)
        return get_inputs(db, parcel_id)[section]

    return handler


def _make_put(section: str):
    model = MODELS[section]

    def handler(
        parcel_id: str,
        body: model,
        user: User = Depends(require("inputs:write")),
        db: Session = Depends(get_db),
    ):
        visible_parcel(db, user, parcel_id)
        data = body.model_dump()
        row = db.get(ParcelInput, (parcel_id, section))
        if row:
            row.data = data
        else:
            db.add(ParcelInput(parcel_id=parcel_id, section=section, data=data))
        db.commit()
        return data

    return handler


for section, path in (("soil", "soil"), ("landCover", "land-cover"), ("rainfall", "rainfall")):
    router.add_api_route(f"/parcels/{{parcel_id}}/{path}", _make_get(section), methods=["GET"])
    router.add_api_route(f"/parcels/{{parcel_id}}/{path}", _make_put(section), methods=["PUT"])
