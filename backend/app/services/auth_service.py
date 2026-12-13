"""Registration and login rules."""
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.exceptions import ConflictError, UnauthorizedError
from app.core.security import create_access_token, hash_password, verify_password
from app.models.user import User, UserRole
from app.repositories.user_repository import UserRepository
from app.schemas.auth import LoginRequest, TokenResponse
from app.schemas.user import UserCreate, UserRead


class AuthService:
    def __init__(self, db: Session):
        self.db = db
        self.users = UserRepository(db)

    def register(self, data: UserCreate) -> TokenResponse:
        """Create a normal user. Admins are only created via the seed script."""
        if self.users.get_by_email(data.email):
            raise ConflictError("An account with this email already exists")
        user = User(
            full_name=data.full_name,
            email=data.email,
            hashed_password=hash_password(data.password),
            role=UserRole.USER,
        )
        try:
            self.users.add(user)
            self.db.commit()
        except IntegrityError:  # lost a race with a concurrent registration
            self.db.rollback()
            raise ConflictError("An account with this email already exists")
        return self._token_for(user)

    def login(self, data: LoginRequest) -> TokenResponse:
        user = self.users.get_by_email(data.email)
        # Same message for unknown email and wrong password: don't reveal which accounts exist.
        if user is None or not verify_password(data.password, user.hashed_password):
            raise UnauthorizedError("Incorrect email or password")
        return self._token_for(user)

    @staticmethod
    def _token_for(user: User) -> TokenResponse:
        return TokenResponse(
            access_token=create_access_token(user.id, user.role.value),
            user=UserRead.model_validate(user),
        )
