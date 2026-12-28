from django.urls import path
from .views import PublicRestaurantListView, RestaurantDashboardView, RestaurantProfileView

urlpatterns = [
    path("profile/", RestaurantProfileView.as_view(), name="restaurant-profile"),
    path("dashboard/", RestaurantDashboardView.as_view(), name="restaurant-dashboard"),
    path("", PublicRestaurantListView.as_view(), name="restaurant-list"),
]
