from rest_framework.routers import SimpleRouter

from . import views

router = SimpleRouter()

router.register("orders", views.OrderViewSet, basename="order")
router.register("admin/orders", views.AdminOrderViewSet, basename="admin-order")

urlpatterns = router.urls
