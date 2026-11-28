from catalog.models import Product
from rest_framework import permissions, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import ValidationError
from rest_framework.generics import get_object_or_404
from rest_framework.response import Response

from .models import Cart, CartItem
from .serializers import CartSerializer


def get_cart(user):
    """Every user has one cart. Create it the first time it is needed."""
    cart, _ = Cart.objects.get_or_create(user=user)
    return cart


def positive_int(value, field_name, default=None):
    """Turn input into a whole number of 1 or more, or raise a clear 400 error."""
    if value is None:
        if default is not None:
            return default
        raise ValidationError({"detail": f"{field_name} is required."})
    try:
        number = int(value)
    except (TypeError, ValueError):
        raise ValidationError({"detail": f"{field_name} must be a whole number."})
    if number < 1:
        raise ValidationError({"detail": f"{field_name} must be at least 1."})
    return number


def stock_error(product):
    return ValidationError(
        {
            "detail": f"Only {product.stock} item(s) of '{product.name}' available in stock."
        }
    )


class CartViewSet(viewsets.GenericViewSet):
    serializer_class = CartSerializer
    permission_classes = [permissions.IsAuthenticated]

    def cart_response(self, cart):
        cart = Cart.objects.prefetch_related("items__product__category").get(pk=cart.pk)
        return Response(self.get_serializer(cart).data)

    def get_item(self, pk):
        return get_object_or_404(
            CartItem.objects.select_related("product", "cart"),
            id=pk,
            cart__user=self.request.user,
        )

    def list(self, request):
        return self.cart_response(get_cart(request.user))

    @action(detail=False, methods=["POST"])
    def add(self, request):
        product_id = positive_int(request.data.get("product_id"), "product_id")
        quantity = positive_int(request.data.get("quantity"), "quantity", default=1)

        product = get_object_or_404(Product, id=product_id, is_active=True)
        cart = get_cart(request.user)

        item = CartItem.objects.filter(cart=cart, product=product).first()
        new_quantity = (item.quantity if item else 0) + quantity

        if new_quantity > product.stock:
            raise stock_error(product)

        if item:
            item.quantity = new_quantity
            item.save()
        else:
            CartItem.objects.create(cart=cart, product=product, quantity=new_quantity)

        return self.cart_response(cart)

    # PATCH /cart/<item id>/increase/
    @action(detail=True, methods=["PATCH"])
    def increase(self, request, pk=None):
        item = self.get_item(pk)
        if not item.product.is_active or item.quantity + 1 > item.product.stock:
            raise stock_error(item.product)
        item.quantity += 1
        item.save()
        return self.cart_response(item.cart)

    # PATCH /cart/<item id>/decrease/   (at quantity 1 this removes the item)
    @action(detail=True, methods=["PATCH"])
    def decrease(self, request, pk=None):
        item = self.get_item(pk)
        cart = item.cart
        if item.quantity > 1:
            item.quantity -= 1
            item.save()
        else:
            item.delete()
        return self.cart_response(cart)

    # DELETE /cart/<item id>/remove/
    @action(detail=True, methods=["DELETE"])
    def remove(self, request, pk=None):
        item = self.get_item(pk)
        cart = item.cart
        item.delete()
        return self.cart_response(cart)

    # DELETE /cart/clear/
    @action(detail=False, methods=["DELETE"])
    def clear(self, request):
        cart = get_cart(request.user)
        cart.items.all().delete()
        return self.cart_response(cart)
