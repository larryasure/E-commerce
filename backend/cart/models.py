from decimal import Decimal

from catalog.models import Product
from django.conf import settings
from django.contrib.auth.models import User
from django.db import models


class Cart(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name="cart")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True) 
    
    
    def __str__(self):
        return f"{self.user.username}'s cart"

    def summary(self):
        items = list(self.items.all())
        subtotal = sum((i.product.price * i.quantity for i in items), Decimal(0))
        total_items = sum(i.quantity for i in items)

        if total_items and subtotal < settings.FREE_SHIPPING_THRESHOLD:
            shipping = settings.SHIPPING_FEE
        else:
            shipping = Decimal(0)

        return {
            "subtotal": subtotal,
            "total_items": total_items,
            "shipping": shipping,
            "grand_total": subtotal + shipping,
        }


class CartItem(models.Model):
    cart = models.ForeignKey(Cart, on_delete=models.CASCADE, related_name="items")
    product = models.ForeignKey(Product, on_delete=models.CASCADE)
    quantity = models.PositiveIntegerField()

    class Meta:
        unique_together = ("cart", "product")
        ordering = ["id"]

    def __str__(self):
        return f"{self.quantity} x {self.product.name}"
