from accounts.serializers import UserSerializer
from catalog.serializers import ProductSerializer
from rest_framework import serializers

from .models import ORDER_STATUS_TRANSITIONS, Order, OrderItem


class OrderItemSerializer(serializers.ModelSerializer):
    product = ProductSerializer(read_only=True)

    class Meta:
        model = OrderItem
        fields = ["id", "order", "product", "quantity", "price"]
        read_only_fields = fields


class OrderSerializer(serializers.ModelSerializer):
    items = OrderItemSerializer(many=True, read_only=True)
    user = UserSerializer(read_only=True)

    class Meta:
        model = Order
        fields = [
            "id",
            "order_number",
            "user",
            "items",
            "total_price",
            "payment_status",
            "order_status",
            "payment_intent_id",
            "tx_ref",
            "shipping_address",
            "created_at",
            "updated_at",
        ]
        read_only_fields = fields


class AdminOrderStatusSerializer(serializers.ModelSerializer):
    class Meta:
        model = Order
        fields = ["order_status"]

    def validate_order_status(self, new_status):
        order = self.instance  # the order being changed
        current = order.order_status

        if new_status == current:
            return new_status

        if new_status not in ORDER_STATUS_TRANSITIONS.get(current, set()):
            raise serializers.ValidationError(
                f"An order that is {current.lower()} cannot be changed to {new_status.lower()}."
            )

        if new_status in ("SHIPPED", "DELIVERED") and order.payment_status != "PAID":
            raise serializers.ValidationError(
                "Only paid orders can be shipped or delivered."
            )

        if new_status == "CANCELED" and order.payment_status == "PAID":
            raise serializers.ValidationError()

        return new_status
