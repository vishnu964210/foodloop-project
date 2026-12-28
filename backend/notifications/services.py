from .models import Notification


def create_notification(
    recipient,
    notification_type,
    title,
    message,
    related_donation_id=None,
    related_request_id=None,
):
    return Notification.objects.create(
        recipient=recipient,
        notification_type=notification_type,
        title=title,
        message=message,
        related_donation_id=related_donation_id,
        related_request_id=related_request_id,
    )
