import random

from catalog.models import Product
from django.contrib.auth.models import User
from django.db import models

ORDER_STATUS_TRANSITIONS = {
    "PROCESSING": {"SHIPPED", "CANCELED"},
    "SHIPPED": {"DELIVERED"},
    "DELIVERED": set(),
    "CANCELED": set(),
}


class Order(models.Model):
    PAYMENT_CHOICES = [
        ("PENDING", "pending"),
        ("PAID", "paid"),
        ("FAILED", "failed"),
    ]
    STATUS_CHOICES = [
        ("PROCESSING", "processing"),
        ("SHIPPED", "shipped"),
        ("DELIVERED", "delivered"),
        ("CANCELED", "canceled"),
    ]

    user = models.ForeignKey(
        User, on_delete=models.SET_NULL, related_name="orders", null=True
    )
    total_price = models.DecimalField(max_digits=10, decimal_places=2, default=0)

    payment_status = models.CharField(
        max_length=100, choices=PAYMENT_CHOICES, default="PENDING", db_index=True
    )
    order_status = models.CharField(
        max_length=200, choices=STATUS_CHOICES, default="PROCESSING", db_index=True
    )

    payment_intent_id = models.CharField(max_length=255, null=True, blank=True)
    tx_ref = models.CharField(max_length=255, null=True, blank=True, unique=True)

    shipping_address = models.TextField(blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    order_number = models.CharField(
        unique=True, max_length=20, editable=False, blank=True
    )

    class Meta:
        ordering = ["-created_at"]

    def save(self, *args, **kwargs):
        if not self.order_number:
            while True:
                number = f"PP{random.randint(10000000, 99999999)}"
                if not Order.objects.filter(order_number=number).exists():
                    self.order_number = number
                    break
        super().save(*args, **kwargs)

    def __str__(self):
        who = self.user.username if self.user else "Guest"
        return f"#{self.order_number or self.id} by {who}"


class OrderItem(models.Model):
    order = models.ForeignKey(Order, related_name="items", on_delete=models.CASCADE)

    product = models.ForeignKey(Product, on_delete=models.PROTECT)
    quantity = models.PositiveIntegerField(default=1)

    price = models.DecimalField(max_digits=10, decimal_places=2)

    def __str__(self):
        return (
            f"{self.quantity} x {self.product.name} (Order #{self.order.order_number})"
        )
