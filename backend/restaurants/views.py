from django.db.models import Count, Sum
from django.utils import timezone
from rest_framework import generics, status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.permissions import IsRestaurant
from donations.models import DonationRequest, FoodDonation
from donations.utils import expire_overdue_donations
from .models import RestaurantProfile
from .serializers import RestaurantProfileSerializer


class RestaurantProfileView(APIView):
    permission_classes = [IsAuthenticated, IsRestaurant]

    def get(self, request):
        profile = RestaurantProfile.objects.filter(user=request.user).annotate(
            total_donations=Count("donations")
        ).first()
        if not profile:
            return Response({"detail": "Restaurant profile not created yet."}, status=status.HTTP_404_NOT_FOUND)
        return Response(RestaurantProfileSerializer(profile).data)

    def put(self, request):
        return self._save_profile(request, partial=False)

    def patch(self, request):
        return self._save_profile(request, partial=True)

    def _save_profile(self, request, partial=True):
        profile = RestaurantProfile.objects.filter(user=request.user).first()
        if profile:
            serializer = RestaurantProfileSerializer(profile, data=request.data, partial=partial)
        else:
            serializer = RestaurantProfileSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save(user=request.user)
        return Response(serializer.data, status=status.HTTP_200_OK if profile else status.HTTP_201_CREATED)


class RestaurantDashboardView(APIView):
    permission_classes = [IsAuthenticated, IsRestaurant]

    def get(self, request):
        expire_overdue_donations()
        profile = getattr(request.user, "restaurant_profile", None)
        if not profile:
            return Response(
                {
                    "profile_complete": False,
                    "stats": {
                        "total_donations": 0,
                        "active_donations": 0,
                        "pending_requests": 0,
                        "approved_requests": 0,
                        "completed_donations": 0,
                        "expired_donations": 0,
                        "total_meals_donated": 0,
                        "estimated_kg_saved": 0,
                    },
                    "recent_donations": [],
                    "recent_requests": [],
                }
            )

        donations = FoodDonation.objects.filter(restaurant=profile)
        requests_qs = DonationRequest.objects.filter(donation__restaurant=profile)
        completed_reqs = requests_qs.filter(status=DonationRequest.Status.COMPLETED)

        meals_donated = completed_reqs.aggregate(total=Sum("requested_quantity"))["total"] or 0
        kg_saved = (
            donations.filter(status=FoodDonation.Status.COMPLETED).aggregate(
                total=Sum("estimated_weight_kg")
            )["total"]
            or 0
        )

        from donations.serializers import DonationRequestSerializer, FoodDonationSerializer

        recent_donations = donations.select_related("restaurant").order_by("-created_at")[:5]
        recent_requests = requests_qs.select_related("donation", "ngo", "ngo__user").order_by("-created_at")[:5]

        return Response(
            {
                "profile_complete": True,
                "restaurant_name": profile.name,
                "stats": {
                    "total_donations": donations.count(),
                    "active_donations": donations.filter(
                        status__in=[
                            FoodDonation.Status.AVAILABLE,
                            FoodDonation.Status.REQUESTED,
                            FoodDonation.Status.APPROVED,
                        ],
                        expiry_time__gt=timezone.now(),
                    ).count(),
                    "pending_requests": requests_qs.filter(status=DonationRequest.Status.REQUESTED).count(),
                    "approved_requests": requests_qs.filter(status=DonationRequest.Status.APPROVED).count(),
                    "completed_donations": donations.filter(status=FoodDonation.Status.COMPLETED).count(),
                    "expired_donations": donations.filter(status=FoodDonation.Status.EXPIRED).count(),
                    "total_meals_donated": float(meals_donated),
                    "estimated_kg_saved": float(kg_saved),
                },
                "recent_donations": FoodDonationSerializer(
                    recent_donations, many=True, context={"request": request}
                ).data,
                "recent_requests": DonationRequestSerializer(
                    recent_requests, many=True, context={"request": request}
                ).data,
            }
        )


class PublicRestaurantListView(generics.ListAPIView):
    permission_classes = [IsAuthenticated]
    serializer_class = RestaurantProfileSerializer
    search_fields = ["name", "city", "address"]

    def get_queryset(self):
        return RestaurantProfile.objects.select_related("user").annotate(
            total_donations=Count("donations")
        )
