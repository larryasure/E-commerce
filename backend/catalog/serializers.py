from datetime import timedelta

from django.utils import timezone
from django.utils.text import slugify
from rest_framework import serializers

from .models import Category, Product, Wishlist


def unique_slug(model, name):
    base = slugify(name) or model.__name__.lower()
    slug, counter = base, 2
    while model.objects.filter(slug=slug).exists():
        slug = f"{base}-{counter}"
        counter += 1
    return slug


class CategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = ["id", "name", "slug", "stock", "image"]
        read_only_fields = ["id", "slug"]

    def create(self, validated_data):
        validated_data["slug"] = unique_slug(Category, validated_data["name"])
        return super().create(validated_data)


class ProductSerializer(serializers.ModelSerializer):
    category = CategorySerializer(read_only=True)
    category_id = serializers.PrimaryKeyRelatedField(
        queryset=Category.objects.all(), source="category", write_only=True
    )

    is_new = serializers.SerializerMethodField()
    is_in_wishlist = serializers.SerializerMethodField()

    class Meta:
        model = Product
        fields = [
            "id",
            "category",
            "category_id",
            "name",
            "slug",
            "description",
            "price",
            "image",
            "created_at",
            "stock",
            "is_active",
            "featured",
            "is_new",
            "is_in_wishlist",
            "discount_percentage",
            "original_price",
            "rating",
            "rating_count",
        ]
        read_only_fields = [
            "id",
            "slug",
            "created_at",
            "is_new",
            "is_in_wishlist",
            "discount_percentage",
            "rating",
            "rating_count",
        ]
        extra_kwargs = {
            "price": {"min_value": 0},  # no negative prices or stock
            "stock": {"min_value": 0},
        }

    def get_is_new(self, obj):
        return obj.created_at >= timezone.now() - timedelta(days=3)

    def get_is_in_wishlist(self, obj):
        request = self.context.get("request")
        if not request or not request.user.is_authenticated:
            return False

        ids = self.context.get("_wishlist_ids")
        if ids is None:
            ids = set(
                Wishlist.objects.filter(user=request.user).values_list(
                    "product_id", flat=True
                )
            )
            self.context["_wishlist_ids"] = ids
        return obj.id in ids

    def create(self, validated_data):
        validated_data["slug"] = unique_slug(Product, validated_data["name"])
        return super().create(validated_data)


class WishlistSerializer(serializers.ModelSerializer):
    product = ProductSerializer(read_only=True)
    product_id = serializers.PrimaryKeyRelatedField(
        queryset=Product.objects.all(), source="product", write_only=True
    )

    class Meta:
        model = Wishlist
        fields = ["id", "product", "product_id", "created_at"]
