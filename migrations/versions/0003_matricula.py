"""Matrícula de usuario, única, para iniciar sesión junto con el correo.

Los usuarios existentes reciben una matrícula provisional (U + inicio de su id) que el
administrador puede cambiar después.

Revision ID: 0003_matricula
Revises: 0002_real_data
"""
import sqlalchemy as sa
from alembic import op

revision = "0003_matricula"
down_revision = "0002_real_data"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("users", sa.Column("matricula", sa.String(20), nullable=True))
    bind = op.get_bind()
    ids = [row[0] for row in bind.execute(sa.text("SELECT id FROM users"))]
    for uid in ids:
        bind.execute(sa.text("UPDATE users SET matricula = :m WHERE id = :i"), {"m": "U" + uid[:8].upper(), "i": uid})
    op.create_index("ix_users_matricula", "users", ["matricula"], unique=True)


def downgrade() -> None:
    op.drop_index("ix_users_matricula", table_name="users")
    op.drop_column("users", "matricula")
