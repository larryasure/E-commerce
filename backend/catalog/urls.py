from rest_framework.routers import SimpleRouter

from . import views

router = SimpleRouter()
router.register("categories", views.CategoryViewSet)
router.register("products", views.ProductViewSet, basename="product")
router.register("wishlist", views.WishlistViewSet, basename="wishlist")

urlpatterns = router.urls
