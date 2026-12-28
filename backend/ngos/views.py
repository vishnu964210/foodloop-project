from django.db.models import Count, Sum
from django.utils import timezone
from rest_framework import generics, status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.permissions import IsNGO
from donations.models import DonationRequest, FoodDonation
from donations.utils import expire_overdue_donations, haversine_km
from .models import NGOProfile
from .serializers import NGOProfileSerializer


class NGOProfileView(APIView):
    permission_classes = [IsAuthenticated, IsNGO]

    def get(self, request):
        profile = NGOProfile.objects.filter(user=request.user).annotate(
            total_requests=Count("requests")
        ).first()
        if not profile:
            return Response({"detail": "NGO profile not created yet."}, status=status.HTTP_404_NOT_FOUND)
        return Response(NGOProfileSerializer(profile).data)

    def put(self, request):
        return self._save_profile(request, partial=False)

    def patch(self, request):
        return self._save_profile(request, partial=True)

    def _save_profile(self, request, partial=True):
        profile = NGOProfile.objects.filter(user=request.user).first()
        if profile:
            serializer = NGOProfileSerializer(profile, data=request.data, partial=partial)
        else:
            serializer = NGOProfileSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save(user=request.user)
        return Response(serializer.data, status=status.HTTP_200_OK if profile else status.HTTP_201_CREATED)


class NGODashboardView(APIView):
    permission_classes = [IsAuthenticated, IsNGO]

    def get(self, request):
        expire_overdue_donations()
        profile = getattr(request.user, "ngo_profile", None)
        now = timezone.now()

        available_qs = FoodDonation.objects.filter(
            status__in=[
                FoodDonation.Status.AVAILABLE,
                FoodDonation.Status.REQUESTED,
                FoodDonation.Status.APPROVED,
            ],
            available_quantity__gt=0,
            expiry_time__gt=now,
        ).select_related("restaurant")

        if not profile:
            return Response(
                {
                    "profile_complete": False,
                    "stats": {
                        "nearby_available": 0,
                        "total_requests": 0,
                        "pending_requests": 0,
                        "approved_pickups": 0,
                        "picked_up": 0,
                        "completed_pickups": 0,
                        "meals_received": 0,
                    },
                    "recent_requests": [],
                    "nearby_donations": [],
                }
            )

        requests_qs = DonationRequest.objects.filter(ngo=profile).select_related("donation", "donation__restaurant")
        meals_received = (
            requests_qs.filter(status=DonationRequest.Status.COMPLETED).aggregate(
                total=Sum("requested_quantity")
            )["total"]
            or 0
        )

        # Compute nearby donations within service radius
        ngo_lat = float(profile.latitude)
        ngo_lon = float(profile.longitude)
        radius = float(profile.service_radius_km)
        nearby = []
        for d in available_qs:
            dist = haversine_km(ngo_lat, ngo_lon, float(d.latitude), float(d.longitude))
            if dist <= radius:
                d.distance_km = round(dist, 2)
                nearby.append(d)
        nearby.sort(key=lambda item: item.distance_km)

        from donations.serializers import DonationRequestSerializer, FoodDonationSerializer

        return Response(
            {
                "profile_complete": True,
                "organization_name": profile.organization_name,
                "service_radius_km": profile.service_radius_km,
                "stats": {
                    "nearby_available": len(nearby),
                    "total_requests": requests_qs.count(),
                    "pending_requests": requests_qs.filter(status=DonationRequest.Status.REQUESTED).count(),
                    "approved_pickups": requests_qs.filter(status=DonationRequest.Status.APPROVED).count(),
                    "picked_up": requests_qs.filter(status=DonationRequest.Status.PICKED_UP).count(),
                    "completed_pickups": requests_qs.filter(status=DonationRequest.Status.COMPLETED).count(),
                    "meals_received": float(meals_received),
                },
                "recent_requests": DonationRequestSerializer(
                    requests_qs.order_by("-created_at")[:5], many=True, context={"request": request}
                ).data,
                "nearby_donations": FoodDonationSerializer(
                    nearby[:5], many=True, context={"request": request}
                ).data,
            }
        )


class PublicNGOListView(generics.ListAPIView):
    permission_classes = [IsAuthenticated]
    serializer_class = NGOProfileSerializer
    search_fields = ["organization_name", "city", "address"]

    def get_queryset(self):
        return NGOProfile.objects.select_related("user").annotate(total_requests=Count("requests"))
