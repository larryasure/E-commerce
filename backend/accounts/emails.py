from django.conf import settings
from django.core.mail import EmailMultiAlternatives
from django.template.loader import render_to_string


def send_email(subject, user, title, message, button_text="", button_url="", note=""):
    """Build the HTML email from the template and send it."""
    html = render_to_string(
        "accounts/email.html",
        {
            "username": user.username,
            "title": title,
            "message": message,
            "button_text": button_text,
            "button_url": button_url,
            "note": note,
        },
    )
    # The plain-text version is for email apps that cannot show HTML.
    text = f"{message}\n\n{button_url}" if button_url else message

    mail = EmailMultiAlternatives(
        subject, text, settings.DEFAULT_FROM_EMAIL, [user.email]
    )
    mail.attach_alternative(html, "text/html")
    mail.send()

    # Development helper: the console prints emails in a scrambled format,
    # so we also print the link plainly so you can copy it.
    if settings.DEBUG and button_url:
        print("\n>>> EMAIL LINK:", button_url, "\n")


def send_verification_email(user, url):
    hours = settings.PASSWORD_RESET_TIMEOUT // 3600
    send_email(
        "Verify your email address",
        user,
        title="Verify your email",
        message="Thanks for registering with PrimePack. Please confirm your email address.",
        button_text="Verify email",
        button_url=url,
        note=f"This link expires in {hours} hours. If you did not create an account, ignore this email.",
    )


def send_welcome_email(user):
    send_email(
        "Welcome to PrimePack",
        user,
        title="Welcome to PrimePack",
        message="Your email is verified and your account is now active. Start shopping!",
        button_text="Start shopping",
        button_url=settings.FRONTEND_URL,
    )


def send_password_reset_email(user, url):
    hours = settings.PASSWORD_RESET_TIMEOUT // 3600
    send_email(
        "Reset your password",
        user,
        title="Reset your password",
        message="We received a request to reset your password.",
        button_text="Reset password",
        button_url=url,
        note=f"This link expires in {hours} hours. If you did not ask for this, ignore this email.",
    )
