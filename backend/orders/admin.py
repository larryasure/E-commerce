from django.contrib import admin

from .models import Order, OrderItem


class OrderItemInline(admin.TabularInline):
    model = OrderItem
    raw_id_fields = ["product"]
    extra = 0


@admin.register(Order)
class OrderAdmin(admin.ModelAdmin):
    list_display = [
        "order_number",
        "user",
        "total_price",
        "payment_status",
        "order_status",
        "created_at",
    ]
    list_filter = ["payment_status", "order_status", "created_at"]
    search_fields = ["order_number", "user__username", "tx_ref"]

    readonly_fields = [
        "order_number",
        "total_price",
        "tx_ref",
        "payment_intent_id",
        "created_at",
        "updated_at",
    ]
    inlines = [OrderItemInline]
