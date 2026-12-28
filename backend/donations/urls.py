from django.urls import path
from .views import (
    ApproveRequestView,
    CancelRequestView,
    CompleteRequestView,
    ConfirmPickupView,
    DonationCancelView,
    DonationDetailView,
    DonationHistoryTimelineView,
    DonationListCreateView,
    DonationRequestDetailView,
    DonationRequestListCreateView,
    NearbyDonationsView,
    PublicDonationsPreviewView,
    RejectRequestView,
)

urlpatterns = [
    path("", DonationListCreateView.as_view(), name="donation-list-create"),
    path("public-preview/", PublicDonationsPreviewView.as_view(), name="donation-public-preview"),
    path("nearby/", NearbyDonationsView.as_view(), name="donation-nearby"),
    path("requests/", DonationRequestListCreateView.as_view(), name="request-list-create"),
    path("requests/<int:pk>/", DonationRequestDetailView.as_view(), name="request-detail"),
    path("requests/<int:pk>/approve/", ApproveRequestView.as_view(), name="request-approve"),
    path("requests/<int:pk>/reject/", RejectRequestView.as_view(), name="request-reject"),
    path("requests/<int:pk>/cancel/", CancelRequestView.as_view(), name="request-cancel"),
    path("requests/<int:pk>/pickup/", ConfirmPickupView.as_view(), name="request-pickup"),
    path("requests/<int:pk>/complete/", CompleteRequestView.as_view(), name="request-complete"),
    path("<int:pk>/", DonationDetailView.as_view(), name="donation-detail"),
    path("<int:pk>/history/", DonationHistoryTimelineView.as_view(), name="donation-history"),
    path("<int:pk>/cancel/", DonationCancelView.as_view(), name="donation-cancel"),
]
