from rest_framework.permissions import SAFE_METHODS, BasePermission


class IsAdminOrReadOnly(BasePermission):
    """Anyone can read. Only staff can create, edit or delete."""

    def has_permission(self, request, view):
        # SAFE_METHODS = GET, HEAD, OPTIONS (they only read)
        if request.method in SAFE_METHODS:
            return True
        return bool(
            request.user and request.user.is_authenticated and request.user.is_staff
        )
