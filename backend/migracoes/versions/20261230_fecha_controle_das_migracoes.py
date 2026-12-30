"""fecha o controle das migrações"""
from alembic import op

revision = 'a81c5e0d37f2'
down_revision = '4492136ffed1'
branch_labels = None
depends_on = None


def upgrade() -> None:
    # o Alembic cria esta tabela sozinho, e o Supabase a publicaria aberta na API dele
    op.execute("ALTER TABLE alembic_version ENABLE ROW LEVEL SECURITY")


def downgrade() -> None:
    op.execute("ALTER TABLE alembic_version DISABLE ROW LEVEL SECURITY")
