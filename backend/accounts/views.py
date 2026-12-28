from datetime import timedelta
from django.contrib.auth import get_user_model
from django.db.models import Count, Q, Sum
from django.db.models.functions import TruncMonth
from django.utils import timezone
from rest_framework import generics, status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.views import TokenObtainPairView

from donations.models import DonationRequest, DonationStatusHistory, FoodDonation
from donations.serializers import DonationStatusHistorySerializer, FoodDonationSerializer
from donations.utils import expire_overdue_donations
from ngos.models import NGOProfile
from ngos.serializers import NGOProfileSerializer
from restaurants.models import RestaurantProfile
from restaurants.serializers import RestaurantProfileSerializer
from .models import ContactInquiry
from .permissions import IsAdminRole
from .serializers import (
    AdminUserSerializer,
    ChangePasswordSerializer,
    ContactInquirySerializer,
    EmailTokenObtainPairSerializer,
    RegisterSerializer,
    UserSerializer,
)

User = get_user_model()


class RegisterView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = RegisterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        refresh = RefreshToken.for_user(user)
        return Response(
            {
                "access": str(refresh.access_token),
                "refresh": str(refresh),
                "user": UserSerializer(user).data,
            },
            status=status.HTTP_201_CREATED,
        )


class LoginView(TokenObtainPairView):
    permission_classes = [AllowAny]
    serializer_class = EmailTokenObtainPairSerializer


class LogoutView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        refresh_token = request.data.get("refresh")
        if refresh_token:
            try:
                token = RefreshToken(refresh_token)
                token.blacklist()
            except Exception:
                pass
        return Response({"detail": "Successfully logged out."})


class MeView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response(UserSerializer(request.user).data)

    def patch(self, request):
        serializer = UserSerializer(request.user, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)


class ChangePasswordView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = ChangePasswordSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        if not request.user.check_password(serializer.validated_data["old_password"]):
            return Response({"error": "Current password is incorrect."}, status=status.HTTP_400_BAD_REQUEST)
        request.user.set_password(serializer.validated_data["new_password"])
        request.user.save(update_fields=["password"])
        return Response({"detail": "Password updated successfully."})


class ContactInquiryCreateView(generics.CreateAPIView):
    permission_classes = [AllowAny]
    queryset = ContactInquiry.objects.all()
    serializer_class = ContactInquirySerializer


class PublicImpactStatsView(APIView):
    """Real aggregate impact numbers for the public landing/about pages."""

    permission_classes = [AllowAny]

    def get(self, request):
        completed_meals = (
            DonationRequest.objects.filter(status=DonationRequest.Status.COMPLETED).aggregate(
                total=Sum("requested_quantity")
            )["total"]
            or 0
        )
        kg_saved = (
            FoodDonation.objects.filter(status=FoodDonation.Status.COMPLETED).aggregate(
                total=Sum("estimated_weight_kg")
            )["total"]
            or 0
        )
        return Response(
            {
                "restaurants": RestaurantProfile.objects.count(),
                "ngos": NGOProfile.objects.count(),
                "donations_total": FoodDonation.objects.count(),
                "donations_completed": FoodDonation.objects.filter(
                    status=FoodDonation.Status.COMPLETED
                ).count(),
                "meals_redistributed": float(completed_meals),
                "food_saved_kg": float(kg_saved),
            }
        )


# ---- ADMIN ENDPOINTS ----


class AdminDashboardView(APIView):
    permission_classes = [IsAuthenticated, IsAdminRole]

    def get(self, request):
        expire_overdue_donations()
        donations = FoodDonation.objects.all()
        requests_qs = DonationRequest.objects.all()

        completed_meals = (
            requests_qs.filter(status=DonationRequest.Status.COMPLETED).aggregate(
                total=Sum("requested_quantity")
            )["total"]
            or 0
        )
        kg_saved = (
            donations.filter(status=FoodDonation.Status.COMPLETED).aggregate(
                total=Sum("estimated_weight_kg")
            )["total"]
            or 0
        )

        # Category breakdown
        category_data = list(
            donations.values("category").annotate(count=Count("id")).order_by("-count")
        )
        # Status breakdown
        status_data = list(
            donations.values("status").annotate(count=Count("id")).order_by("-count")
        )

        # Monthly trend (last 6 months)
        six_months_ago = timezone.now() - timedelta(days=180)
        monthly_qs = (
            donations.filter(created_at__gte=six_months_ago)
            .annotate(month=TruncMonth("created_at"))
            .values("month")
            .annotate(
                total=Count("id"),
                completed=Count("id", filter=Q(status=FoodDonation.Status.COMPLETED)),
                expired=Count("id", filter=Q(status=FoodDonation.Status.EXPIRED)),
            )
            .order_by("month")
        )
        monthly_trend = [
            {
                "month": row["month"].strftime("%b %Y") if row["month"] else "",
                "total": row["total"],
                "completed": row["completed"],
                "expired": row["expired"],
            }
            for row in monthly_qs
        ]

        recent_activity = DonationStatusHistory.objects.select_related(
            "donation", "changed_by"
        ).order_by("-created_at")[:10]

        return Response(
            {
                "stats": {
                    "total_users": User.objects.count(),
                    "total_restaurants": RestaurantProfile.objects.count(),
                    "total_ngos": NGOProfile.objects.count(),
                    "total_donations": donations.count(),
                    "available_donations": donations.filter(
                        status__in=[FoodDonation.Status.AVAILABLE, FoodDonation.Status.REQUESTED]
                    ).count(),
                    "completed_donations": donations.filter(status=FoodDonation.Status.COMPLETED).count(),
                    "pending_requests": requests_qs.filter(status=DonationRequest.Status.REQUESTED).count(),
                    "expired_donations": donations.filter(status=FoodDonation.Status.EXPIRED).count(),
                    "meals_redistributed": float(completed_meals),
                    "estimated_kg_saved": float(kg_saved),
                    "co2_prevented_kg": round(float(kg_saved) * 2.5, 2),
                },
                "by_category": category_data,
                "by_status": status_data,
                "monthly_trend": monthly_trend,
                "recent_activity": DonationStatusHistorySerializer(recent_activity, many=True).data,
            }
        )


class AdminUserListView(generics.ListAPIView):
    permission_classes = [IsAuthenticated, IsAdminRole]
    serializer_class = AdminUserSerializer
    search_fields = ["email", "full_name", "phone"]

    def get_queryset(self):
        qs = User.objects.select_related("restaurant_profile", "ngo_profile")
        role = self.request.query_params.get("role")
        is_active = self.request.query_params.get("is_active")
        if role:
            qs = qs.filter(role=role.upper())
        if is_active in ("true", "false"):
            qs = qs.filter(is_active=(is_active == "true"))
        return qs


class AdminUserDetailView(generics.RetrieveUpdateDestroyAPIView):
    permission_classes = [IsAuthenticated, IsAdminRole]
    serializer_class = AdminUserSerializer
    queryset = User.objects.select_related("restaurant_profile", "ngo_profile")

    def perform_destroy(self, instance):
        if instance.id == self.request.user.id:
            from rest_framework.exceptions import ValidationError

            raise ValidationError("You cannot delete your own admin account.")
        instance.delete()


class AdminRestaurantListView(generics.ListAPIView):
    permission_classes = [IsAuthenticated, IsAdminRole]
    serializer_class = RestaurantProfileSerializer
    search_fields = ["name", "city", "address", "user__email"]

    def get_queryset(self):
        return RestaurantProfile.objects.select_related("user").annotate(
            total_donations=Count("donations")
        )


class AdminNGOListView(generics.ListAPIView):
    permission_classes = [IsAuthenticated, IsAdminRole]
    serializer_class = NGOProfileSerializer
    search_fields = ["organization_name", "city", "address", "user__email"]

    def get_queryset(self):
        return NGOProfile.objects.select_related("user").annotate(total_requests=Count("requests"))


class AdminDonationListView(generics.ListAPIView):
    permission_classes = [IsAuthenticated, IsAdminRole]
    serializer_class = FoodDonationSerializer
    search_fields = ["food_name", "restaurant__name", "pickup_address"]

    def get_queryset(self):
        expire_overdue_donations()
        qs = FoodDonation.objects.select_related("restaurant", "restaurant__user")
        status_filter = self.request.query_params.get("status")
        category = self.request.query_params.get("category")
        if status_filter:
            qs = qs.filter(status=status_filter.upper())
        if category:
            qs = qs.filter(category=category.upper())
        return qs


class AdminContactInquiryListView(generics.ListAPIView):
    permission_classes = [IsAuthenticated, IsAdminRole]
    serializer_class = ContactInquirySerializer
    queryset = ContactInquiry.objects.all()
