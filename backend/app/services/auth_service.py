"""User authentication and account lookup helpers."""
from sqlalchemy.orm import Session

from app.core import security
from app.models.db_models import User


def normalize_email(email: str) -> str:
    return email.strip().lower()


def get_user_by_id(db: Session, user_id: str) -> User | None:
    return db.query(User).filter(User.id == user_id).first()


def get_user_by_email(db: Session, email: str) -> User | None:
    return db.query(User).filter(User.email == normalize_email(email)).first()


def create_email_user(db: Session, email: str, display_name: str, password: str) -> User:
    user = User(
        email=normalize_email(email),
        display_name=display_name.strip() or normalize_email(email).split("@")[0],
        password_hash=security.hash_password(password),
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


def upsert_google_user(db: Session, email: str, display_name: str, google_sub: str) -> User:
    user = db.query(User).filter(User.google_sub == google_sub).first() or get_user_by_email(db, email)
    if user:
        user.google_sub = google_sub
        user.display_name = display_name.strip() or user.display_name
        db.commit()
        db.refresh(user)
        return user
    user = User(email=normalize_email(email), display_name=display_name.strip() or email, google_sub=google_sub)
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


def authenticate_email_user(db: Session, email: str, password: str) -> User | None:
    user = get_user_by_email(db, email)
    if not user or not user.password_hash or not security.verify_password(password, user.password_hash):
        return None
    return user


def public_user(user: User) -> dict:
    return {"id": user.id, "email": user.email, "display_name": user.display_name}
