from django.conf import settings
from django.core.mail import EmailMultiAlternatives
from django.template.loader import render_to_string


def send_order_confirmation_email(user, order):
    order_url = f"{settings.FRONTEND_URL}/orders/{order.id}"
    html = render_to_string(
        "orders/email.html",
        {"username": user.username, "order": order, "order_url": order_url},
    )
    text = f"Order {order.order_number} confirmed. Track it here: {order_url}"

    mail = EmailMultiAlternatives(
        f"Order confirmed #{order.order_number}",
        text,
        settings.DEFAULT_FROM_EMAIL,
        [user.email],
    )
    mail.attach_alternative(html, "text/html")
    mail.send()
