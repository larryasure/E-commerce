from django.urls import path
from rest_framework.routers import SimpleRouter
from rest_framework_simplejwt.views import (
    TokenBlacklistView,
    TokenObtainPairView,
    TokenRefreshView,
)

from . import views

# A router builds the standard URLs for a ViewSet: /users/ and /users/<id>/
router = SimpleRouter()
router.register("users", views.UserViewSet)

urlpatterns = router.urls + [
    # JWT TOKENS
    path("token/", TokenObtainPairView.as_view()),
    path("token/refresh/", TokenRefreshView.as_view()),
    path("logout/", TokenBlacklistView.as_view()),
    
    
    # The logged-in user
    path("me/", views.get_current_user),
    path("me/profile/", views.MyProfileView.as_view()),
    
    
    # Passwords and email verification
    path("change-password/", views.change_password),
    path("verify-email/<str:uid>/<str:token>/", views.verify_email),
    path("request-password-reset/", views.request_password_reset),
    path("confirm-password-reset/<str:uid>/<str:token>/", views.confirm_password_reset),
]
