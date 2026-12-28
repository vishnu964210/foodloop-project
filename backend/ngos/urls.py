from django.urls import path
from .views import NGODashboardView, NGOProfileView, PublicNGOListView

urlpatterns = [
    path("profile/", NGOProfileView.as_view(), name="ngo-profile"),
    path("dashboard/", NGODashboardView.as_view(), name="ngo-dashboard"),
    path("", PublicNGOListView.as_view(), name="ngo-list"),
]
