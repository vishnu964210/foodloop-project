from django.conf import settings
from django.db import models


class Notification(models.Model):
    class Type(models.TextChoices):
        NEW_REQUEST = "NEW_REQUEST", "New Request"
        REQUEST_APPROVED = "REQUEST_APPROVED", "Request Approved"
        REQUEST_REJECTED = "REQUEST_REJECTED", "Request Rejected"
        REQUEST_CANCELLED = "REQUEST_CANCELLED", "Request Cancelled"
        PICKUP_CONFIRMED = "PICKUP_CONFIRMED", "Pickup Confirmed"
        DONATION_COMPLETED = "DONATION_COMPLETED", "Donation Completed"
        DONATION_EXPIRING = "DONATION_EXPIRING", "Donation Expiring Soon"
        SYSTEM = "SYSTEM", "System"

    recipient = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="notifications",
    )
    notification_type = models.CharField(max_length=30, choices=Type.choices, default=Type.SYSTEM)
    title = models.CharField(max_length=160)
    message = models.TextField()
    is_read = models.BooleanField(default=False)
    related_donation_id = models.PositiveIntegerField(null=True, blank=True)
    related_request_id = models.PositiveIntegerField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["recipient", "is_read", "created_at"]),
        ]

    def __str__(self):
        return f"{self.recipient.email}: {self.title}"
