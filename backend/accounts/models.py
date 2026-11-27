
from django.contrib.auth.models import User
from django.db import models
from django.db.models.signals import post_save
from django.dispatch import receiver


class UserProfile(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name="profile")
    avatar = models.ImageField(
        upload_to="avatars/",
        blank=True,
        null=True,
        default="avatars/default-avatar.png",
    )
    bio = models.TextField(blank=True)
    phone_number = models.CharField(max_length=21, blank=True)
    address = models.TextField(blank=True)
    is_verified = models.BooleanField(default=False)
    customer_id = models.CharField(max_length=20, editable=False, blank=True)

    def __str__(self):
        return f"{self.user.username}'s Profile"



@receiver(post_save, sender=User)
def create_user_profile(sender, instance, created, **kwargs):
    if created:
        UserProfile.objects.create(user=instance)