from django.contrib.auth import authenticate, get_user_model
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from django.db import transaction
from rest_framework import status
from rest_framework.authtoken.models import Token
from rest_framework.decorators import api_view, authentication_classes, permission_classes
from rest_framework.permissions import AllowAny, IsAdminUser
from rest_framework.response import Response

from .default_accounts import ensure_default_account, ensure_default_accounts, is_default_account

User = get_user_model()


def _error(message, code=status.HTTP_400_BAD_REQUEST):
    return Response({"detail": message}, status=code)


def _signed_in(user, code=status.HTTP_200_OK):
    # A fresh token on every sign-in, so an older one stops working.
    Token.objects.filter(user=user).delete()
    token = Token.objects.create(user=user)
    return Response({"token": token.key, "username": user.get_username(), "is_admin": user.is_staff}, status=code)


def _password_problem(password, user):
    try:
        validate_password(password, user)
    except ValidationError as error:
        return " ".join(error.messages)
    return None


def _user_data(user):
    return {"id": user.pk, "username": user.get_username(), "is_admin": user.is_staff}


@api_view(["GET"])
@authentication_classes([])
@permission_classes([AllowAny])
def auth_status(request):
    ensure_default_accounts()
    return Response({"needs_setup": not User.objects.exists()})


@api_view(["POST"])
@authentication_classes([])
@permission_classes([AllowAny])
@transaction.atomic
def setup(request):
    """Creates the first account. Refused once any account exists."""
    if User.objects.exists():
        return _error("An account already exists. Sign in instead.", status.HTTP_403_FORBIDDEN)
    username = str(request.data.get("username", "")).strip()
    password = str(request.data.get("password", ""))
    if not username or len(username) > 150:
        return _error("Enter a username of up to 150 characters.")
    problem = _password_problem(password, User(username=username))
    if problem:
        return _error(problem)
    user = User.objects.create_superuser(username=username, password=password)
    return _signed_in(user, status.HTTP_201_CREATED)


@api_view(["POST"])
@authentication_classes([])
@permission_classes([AllowAny])
def login(request):
    username = str(request.data.get("username", "")).strip()
    ensure_default_account(username)
    user = authenticate(
        username=username,
        password=str(request.data.get("password", "")),
    )
    if user is None:
        return _error("Wrong username or password.")
    return _signed_in(user)


@api_view(["POST"])
def logout(request):
    Token.objects.filter(user=request.user).delete()
    return Response(status=status.HTTP_204_NO_CONTENT)


@api_view(["GET", "POST"])
@permission_classes([IsAdminUser])
def users(request):
    if request.method == "GET":
        return Response([_user_data(user) for user in User.objects.order_by("username")])
    username = str(request.data.get("username", "")).strip()
    password = str(request.data.get("password", ""))
    is_admin = request.data.get("is_admin") is True
    if not username or len(username) > 150:
        return _error("Enter a username of up to 150 characters.")
    if User.objects.filter(username__iexact=username).exists():
        return _error("That username is already taken.")
    problem = _password_problem(password, User(username=username))
    if problem:
        return _error(problem)
    user = User.objects.create_user(username=username, password=password, is_staff=is_admin, is_superuser=is_admin)
    return Response(_user_data(user), status=status.HTTP_201_CREATED)


@api_view(["POST"])
@permission_classes([IsAdminUser])
def reset_password(request, user_id):
    user = User.objects.filter(pk=user_id).first()
    if user is None:
        return _error("That account no longer exists.", status.HTTP_404_NOT_FOUND)
    if is_default_account(user.get_username()):
        return _error("This is a built-in account, so its password can't be changed.")
    password = str(request.data.get("password", ""))
    problem = _password_problem(password, user)
    if problem:
        return _error(problem)
    user.set_password(password)
    user.save(update_fields=["password"])
    # Signs that person out, unless admins are changing their own password.
    if user != request.user:
        Token.objects.filter(user=user).delete()
    return Response(status=status.HTTP_204_NO_CONTENT)
