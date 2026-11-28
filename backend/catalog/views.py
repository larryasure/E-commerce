from config.permissions import IsAdminOrReadOnly
from rest_framework import mixins, permissions, status, viewsets
from rest_framework.response import Response

from .models import Category, Product, Wishlist
from .serializers import CategorySerializer, ProductSerializer, WishlistSerializer


class CategoryViewSet(viewsets.ModelViewSet):
    queryset = Category.objects.all()
    serializer_class = CategorySerializer
    permission_classes = [IsAdminOrReadOnly]


class ProductViewSet(viewsets.ModelViewSet):
    serializer_class = ProductSerializer
    permission_classes = [IsAdminOrReadOnly]

    def get_queryset(self):
        queryset = Product.objects.select_related("category")
        user = self.request.user
        if not (user.is_authenticated and user.is_staff):
            queryset = queryset.filter(is_active=True)
        if self.request.query_params.get("featured") == "true":
            queryset = queryset.filter(featured=True)

        return queryset


class WishlistViewSet(
    mixins.ListModelMixin,
    mixins.RetrieveModelMixin,
    mixins.CreateModelMixin,
    mixins.DestroyModelMixin,
    viewsets.GenericViewSet,
):
    """Mixins let us pick only the actions we want: list, retrieve, create, delete.
    (No update: you just add or remove.)"""

    serializer_class = WishlistSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        # Each user only ever sees their OWN wishlist.
        return Wishlist.objects.filter(user=self.request.user).select_related(
            "product", "product__category"
        )

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        # get_or_create: adding the same product twice does NOT crash.
        item, created = Wishlist.objects.get_or_create(
            user=request.user, product=serializer.validated_data["product"]
        )
        return Response(
            self.get_serializer(item).data,
            status=status.HTTP_201_CREATED if created else status.HTTP_200_OK,
        )
