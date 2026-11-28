from cart.models import Cart
from django.db import transaction
from django.db.models import Q, Sum
from rest_framework import mixins, permissions, status, viewsets
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response

from .models import Order, OrderItem
from .serializers import AdminOrderStatusSerializer, OrderSerializer


def all_orders():
    return (
        Order.objects.select_related("user", "user__profile")
        .prefetch_related("items__product__category")
        .order_by("-created_at")
    )


class OrderViewSet(
    mixins.CreateModelMixin,
    mixins.RetrieveModelMixin,
    mixins.ListModelMixin,
    viewsets.GenericViewSet,
):
    """Customers can list, view and create their own orders. Nothing else."""

    serializer_class = OrderSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):

        return all_orders().filter(user=self.request.user)

    def create(self, request, *args, **kwargs):
        address = (request.data.get("shipping_address") or "").strip()
        if not address:
            raise ValidationError({"detail": "Shipping address is required."})

        cart, _ = Cart.objects.get_or_create(user=request.user)
        items = list(cart.items.select_related("product"))
        if not items:
            raise ValidationError({"detail": "Your cart is empty."})

        for item in items:
            product = item.product
            if not product.is_active or item.quantity > product.stock:
                raise ValidationError(
                    {
                        "detail": f"'{product.name}' is unavailable or has insufficient stock."
                    }
                )

        with transaction.atomic():
            Order.objects.filter(
                user=request.user,
                payment_status__in=["PENDING", "FAILED"],
                order_status="PROCESSING",
            ).update(order_status="CANCELED")

            order = Order.objects.create(
                user=request.user,
                shipping_address=address,
                total_price=cart.summary()["grand_total"],
            )
            OrderItem.objects.bulk_create(
                [
                    OrderItem(
                        order=order,
                        product=item.product,
                        quantity=item.quantity,
                        price=item.product.price,
                    )
                    for item in items
                ]
            )

        order = self.get_queryset().get(pk=order.pk)
        return Response(self.get_serializer(order).data, status=status.HTTP_201_CREATED)

    def list(self, request, *args, **kwargs):
        orders = self.get_queryset()

        total_spent = orders.filter(payment_status="PAID").aggregate(
            total=Sum("total_price")
        )["total"]

        stats = {
            "total_orders": orders.count(),
            "in_transit": orders.filter(order_status="SHIPPED").count(),
            "delivered": orders.filter(order_status="DELIVERED").count(),
            "total_spent": float(total_spent or 0),
        }

        page = self.paginate_queryset(orders)
        response = self.get_paginated_response(
            self.get_serializer(page, many=True).data
        )
        response.data["stats"] = stats
        return response


class AdminOrderViewSet(
    mixins.ListModelMixin,
    mixins.RetrieveModelMixin,
    mixins.UpdateModelMixin,
    viewsets.GenericViewSet,
):
    """
    Staff only: every customer's orders.

    GET   /admin/orders/?order_status=SHIPPED&payment_status=PAID&search=PP1234
    GET   /admin/orders/<id>/
    PATCH /admin/orders/<id>/    body: {"order_status": "SHIPPED"}
    """

    serializer_class = OrderSerializer
    permission_classes = [permissions.IsAdminUser]
    # UpdateModelMixin also allows PUT. We only want PATCH.
    http_method_names = ["get", "patch", "head", "options"]

    def get_queryset(self):
        orders = all_orders()
        params = self.request.query_params  # the ?name=value part of the URL

        order_status = params.get("order_status")
        if order_status:
            orders = orders.filter(order_status=order_status.upper())

        payment_status = params.get("payment_status")
        if payment_status:
            orders = orders.filter(payment_status=payment_status.upper())

        search = (params.get("search") or "").strip()
        if search:
            orders = orders.filter(
                Q(order_number__icontains=search)
                | Q(user__username__icontains=search)
                | Q(user__email__icontains=search)
            )
        return orders

    def partial_update(self, request, *args, **kwargs):
        order = self.get_object()

        serializer = AdminOrderStatusSerializer(order, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()

        return Response(self.get_serializer(self.get_object()).data)
