from catalog.serializers import ProductSerializer
from rest_framework import serializers

from .models import Cart, CartItem


class CartItemSerializer(serializers.ModelSerializer):
    product = ProductSerializer(read_only=True)
    subtotal = serializers.SerializerMethodField()

    class Meta:
        model = CartItem
        fields = ["id", "product", "quantity", "subtotal"]

    def get_subtotal(self, obj):
        return float(obj.product.price * obj.quantity)


class CartSerializer(serializers.ModelSerializer):
    items = CartItemSerializer(many=True, read_only=True)

    class Meta:
        model = Cart
        fields = ["id", "items", "created_at", "updated_at"]

    def to_representation(self, cart):
        data = super().to_representation(cart)
        totals = cart.summary()
        data["subtotal"] = float(totals["subtotal"])
        data["total_items"] = totals["total_items"]
        data["shipping"] = int(totals["shipping"])
        data["grand_total"] = float(totals["grand_total"])
        return data
