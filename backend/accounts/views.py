from django.conf import settings
from django.contrib.auth import password_validation
from django.contrib.auth.models import User
from django.contrib.auth.tokens import default_token_generator
from django.core.exceptions import ValidationError as DjangoValidationError
from django.utils.encoding import force_bytes, force_str
from django.utils.http import urlsafe_base64_decode, urlsafe_base64_encode
from rest_framework import generics, permissions, status, viewsets
from rest_framework.decorators import (
    api_view,
    authentication_classes,
    permission_classes,
)
from rest_framework.response import Response

from .emails import (
    send_password_reset_email,
    send_verification_email,
    send_welcome_email,
)
from .serializers import UserProfileSerializer, UserSerializer


def build_link(user, page):
    uid = urlsafe_base64_encode(force_bytes(user.pk))
    token = default_token_generator.make_token(user)
    return f"{settings.FRONTEND_URL}/{page}/{uid}/{token}/"


def get_user_from_uid(uid):

    try:
        return User.objects.get(pk=force_str(urlsafe_base64_decode(uid)))
    except (User.DoesNotExist, ValueError, TypeError, OverflowError):
        return None


class UserViewSet(viewsets.ModelViewSet):
    queryset = User.objects.all().select_related("profile").order_by("-id")
    serializer_class = UserSerializer

    def get_permissions(self):
        if self.action == "create":
            return [permissions.AllowAny()]
        return [permissions.IsAdminUser()]

    def perform_create(self, serializer):
        user = serializer.save()
        try:
            send_verification_email(user, build_link(user, "verify-email"))
        except Exception as error:
            print("Could not send verification email:", error)


class MyProfileView(generics.RetrieveUpdateAPIView):
    """GET or PATCH /me/profile/ : the logged-in user's own profile."""

    serializer_class = UserProfileSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_object(self):
        return self.request.user.profile


@api_view(["GET"])
@permission_classes([permissions.IsAuthenticated])
def get_current_user(request):
    """GET /me/ : who is logged in? The frontend calls this when the page loads."""
    serializer = UserSerializer(request.user, context={"request": request})
    return Response(serializer.data)


# For links that anyone can open (no login), we switch authentication off with
# authentication_classes([]) so an old, expired login token cannot cause an error.
@api_view(["GET"])
@permission_classes([permissions.AllowAny])
@authentication_classes([])
def verify_email(request, uid, token):
    user = get_user_from_uid(uid)
    if user is None:
        return Response(
            {"error": "Invalid verification link."}, status=status.HTTP_400_BAD_REQUEST
        )

    if not default_token_generator.check_token(user, token):
        return Response(
            {"error": "Verification link has expired or is invalid."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    if user.profile.is_verified:
        return Response({"message": "Email is already verified."})

    user.profile.is_verified = True
    user.profile.save()

    try:
        send_welcome_email(user)
    except Exception as error:
        print("Could not send welcome email:", error)

    return Response({"message": "Email verified successfully! Welcome to PrimePack."})


@api_view(["POST"])
@permission_classes([permissions.AllowAny])
@authentication_classes([])
def request_password_reset(request):
    email = (request.data.get("email") or "").strip()
    user = User.objects.filter(email__iexact=email).first() if email else None

    if user:
        try:
            send_password_reset_email(user, build_link(user, "reset-password"))
        except Exception as error:
            print("Could not send reset email:", error)

    # Same answer whether or not the email exists, so nobody can use this
    # endpoint to find out who has an account.
    return Response(
        {
            "message": "If an account exists with this email, you will receive a password reset link."
        }
    )


@api_view(["POST"])
@permission_classes([permissions.AllowAny])
@authentication_classes([])
def confirm_password_reset(request, uid, token):
    password = request.data.get("password")
    confirm_password = request.data.get("confirm_password")

    if not password or password != confirm_password:
        return Response(
            {"error": "Passwords do not match."}, status=status.HTTP_400_BAD_REQUEST
        )

    user = get_user_from_uid(uid)
    if user is None or not default_token_generator.check_token(user, token):
        return Response(
            {"error": "Password reset link has expired or is invalid."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    try:
        password_validation.validate_password(password, user)
    except DjangoValidationError as exc:
        return Response(
            {"error": " ".join(exc.messages)}, status=status.HTTP_400_BAD_REQUEST
        )

    user.set_password(password)  # hashes the new password
    user.save()
    # Saving changed the user's password hash, which also cancels this token,
    # so the same link cannot be used twice.

    return Response(
        {
            "message": "Password reset successfully! You can now log in with your new password."
        }
    )


@api_view(["POST"])
@permission_classes([permissions.IsAuthenticated])
def change_password(request):
    old_password = request.data.get("old_password")
    new_password = request.data.get("new_password")
    confirm_password = request.data.get("confirm_password")

    # Return 400 here and NOT 401. Your frontend treats 401 as "login expired"
    # and would log the user out.
    if not request.user.check_password(old_password or ""):
        return Response(
            {"error": "Old password is incorrect."}, status=status.HTTP_400_BAD_REQUEST
        )

    if not new_password or new_password != confirm_password:
        return Response(
            {"error": "New passwords do not match."}, status=status.HTTP_400_BAD_REQUEST
        )

    try:
        password_validation.validate_password(new_password, request.user)
    except DjangoValidationError as exc:
        return Response(
            {"error": " ".join(exc.messages)}, status=status.HTTP_400_BAD_REQUEST
        )

    request.user.set_password(new_password)
    request.user.save()

    return Response({"message": "Password changed successfully."})
