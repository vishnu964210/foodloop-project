from django.core.management.base import BaseCommand
from donations.utils import expire_overdue_donations


class Command(BaseCommand):
    help = "Mark overdue donations as EXPIRED and send expiring-soon notifications."

    def handle(self, *args, **options):
        expire_overdue_donations()
        self.stdout.write(self.style.SUCCESS("Expired overdue donations and checked expiring alerts."))
