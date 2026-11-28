from django.contrib.auth import password_validation
from django.contrib.auth.models import User
from django.core.exceptions import ValidationError as DjangoValidationError
from rest_framework import serializers
from rest_framework.validators import UniqueValidator

from .models import UserProfile


class UserProfileSerializer(serializers.ModelSerializer):
    class Meta:
        model = UserProfile
        fields = [
            "id",
            "user",
            "avatar",
            "bio",
            "phone_number",
            "address",
            "is_verified",
            "customer_id",
        ]

        read_only_fields = ["id", "user", "is_verified", "customer_id"]


class UserSerializer(serializers.ModelSerializer):
    profile = UserProfileSerializer(read_only=True)
    password = serializers.CharField(write_only=True)
    email = serializers.EmailField(
        validators=[
            UniqueValidator(
                queryset=User.objects.all(),
                lookup="iexact",
                message="Registration could not be completed with the provided details.",
            )
        ]
    )
    username = serializers.CharField(
        validators=[
            UniqueValidator(
                queryset=User.objects.all(),
                message="Registration could not be completed with the provided details.",
            )
        ]
    )

    class Meta:
        model = User
        fields = ["id", "username", "email", "password", "profile", "is_staff"]
        read_only_fields = ["id", "is_staff"]  # nobody can make themselves staff

    def validate_email(self, value):
        """validate_<fieldname> checks one field. Here we store emails in lowercase."""
        return value.strip().lower()

    def validate(self, attrs):
        """validate() runs after the single fields, with all the data together."""
        password = attrs.get("password")
        if password:
            candidate = User(
                username=attrs.get("username", ""), email=attrs.get("email", "")
            )
            try:
                password_validation.validate_password(password, candidate)
            except DjangoValidationError as exc:
                raise serializers.ValidationError({"password": list(exc.messages)})
        return attrs

    def create(self, validated_data):
        return User.objects.create_user(**validated_data)

    def update(self, instance, validated_data):
        instance.username = validated_data.get("username", instance.username)
        instance.email = validated_data.get("email", instance.email)
        instance.save()
        return instance
