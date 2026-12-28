from django.urls import path
from .views import (
    AdminContactInquiryListView,
    AdminDashboardView,
    AdminDonationListView,
    AdminNGOListView,
    AdminRestaurantListView,
    AdminUserDetailView,
    AdminUserListView,
)

urlpatterns = [
    path("dashboard/", AdminDashboardView.as_view(), name="admin-dashboard"),
    path("users/", AdminUserListView.as_view(), name="admin-users"),
    path("users/<int:pk>/", AdminUserDetailView.as_view(), name="admin-user-detail"),
    path("restaurants/", AdminRestaurantListView.as_view(), name="admin-restaurants"),
    path("ngos/", AdminNGOListView.as_view(), name="admin-ngos"),
    path("donations/", AdminDonationListView.as_view(), name="admin-donations"),
    path("inquiries/", AdminContactInquiryListView.as_view(), name="admin-inquiries"),
]
