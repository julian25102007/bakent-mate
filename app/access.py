from fastapi import HTTPException
from sqlalchemy.orm import Session

from .models import Parcel, User


def visible_parcel(db: Session, user: User, parcel_id: str) -> Parcel:
    """Un productor solo ve sus parcelas; el resto ve todas. Ocultar con 404 evita filtrar IDs."""
    parcel = db.get(Parcel, parcel_id)
    if parcel is None or (user.role == "producer" and parcel.owner_id != user.id):
        raise HTTPException(404, "Parcela no encontrada")
    return parcel
