from rest_framework.routers import SimpleRouter

from . import views

router = SimpleRouter()
router.register("cart", views.CartViewSet, basename="cart")

urlpatterns = router.urls
