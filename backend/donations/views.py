from django.conf import settings
from django.db import transaction
from django.db.models import Count, Q
from django.utils import timezone
from rest_framework import generics, status
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.permissions import IsNGO, IsRestaurant
from notifications.models import Notification
from notifications.services import create_notification
from .models import DonationRequest, DonationStatusHistory, FoodDonation
from .serializers import (
    DonationRequestSerializer,
    DonationStatusHistorySerializer,
    FoodDonationSerializer,
)
from .utils import expire_overdue_donations, haversine_km, record_status_change


class PublicDonationsPreviewView(generics.ListAPIView):
    """Read-only public preview of up to 6 active, non-expired donations for the homepage."""

    permission_classes = [AllowAny]
    serializer_class = FoodDonationSerializer
    pagination_class = None

    def get_queryset(self):
        expire_overdue_donations()
        return (
            FoodDonation.objects.select_related("restaurant")
            .filter(
                status__in=[
                    FoodDonation.Status.AVAILABLE,
                    FoodDonation.Status.REQUESTED,
                ],
                available_quantity__gt=0,
                expiry_time__gt=timezone.now(),
            )
            .order_by("expiry_time")[:6]
        )


class DonationListCreateView(generics.ListCreateAPIView):
    """
    GET: List food donations.
      - NGOs see active, non-expired donations with available_quantity > 0 (supports search, category, lat/lng/radius sorting).
      - Restaurants see their own donations unless `?scope=all` is passed.
      - Admins see all donations.
    POST: Restaurants create a new food donation listing.
    """

    serializer_class = FoodDonationSerializer

    def get_permissions(self):
        if self.request.method == "POST":
            return [IsAuthenticated(), IsRestaurant()]
        return [IsAuthenticated()]

    def get_queryset(self):
        expire_overdue_donations()
        user = self.request.user
        qs = FoodDonation.objects.select_related("restaurant", "restaurant__user").annotate(
            pending_requests_count_val=Count(
                "requests", filter=Q(requests__status=DonationRequest.Status.REQUESTED)
            )
        )

        scope = self.request.query_params.get("scope")
        status_filter = self.request.query_params.get("status")
        category = self.request.query_params.get("category")
        search = self.request.query_params.get("search")
        city = self.request.query_params.get("city")
        history_only = self.request.query_params.get("history")

        if user.role == "RESTAURANT" and scope != "all":
            profile = getattr(user, "restaurant_profile", None)
            if not profile:
                return qs.none()
            qs = qs.filter(restaurant=profile)
            if history_only and history_only.lower() in ("true", "1"):
                qs = qs.filter(
                    status__in=[
                        FoodDonation.Status.COMPLETED,
                        FoodDonation.Status.EXPIRED,
                        FoodDonation.Status.CANCELLED,
                        FoodDonation.Status.REJECTED,
                    ]
                )
        elif user.role == "NGO":
            qs = qs.filter(
                status__in=[
                    FoodDonation.Status.AVAILABLE,
                    FoodDonation.Status.REQUESTED,
                    FoodDonation.Status.APPROVED,
                ],
                available_quantity__gt=0,
                expiry_time__gt=timezone.now(),
            )

        if status_filter:
            qs = qs.filter(status=status_filter.upper())
        if category:
            qs = qs.filter(category=category.upper())
        if city:
            qs = qs.filter(restaurant__city__icontains=city)
        if search:
            qs = qs.filter(
                Q(food_name__icontains=search)
                | Q(description__icontains=search)
                | Q(restaurant__name__icontains=search)
                | Q(pickup_address__icontains=search)
                | Q(restaurant__city__icontains=search)
            )
        return qs

    def list(self, request, *args, **kwargs):
        queryset = self.filter_queryset(self.get_queryset())
        lat = request.query_params.get("lat")
        lng = request.query_params.get("lng")
        radius_param = request.query_params.get("radius")

        # Default to NGO's saved coordinates if lat/lng not explicitly supplied
        if (lat is None or lng is None) and request.user.role == "NGO":
            profile = getattr(request.user, "ngo_profile", None)
            if profile and request.query_params.get("use_location", "true").lower() != "false":
                lat = str(profile.latitude)
                lng = str(profile.longitude)

        if lat is not None and lng is not None:
            try:
                user_lat = float(lat)
                user_lng = float(lng)
                radius_km = (
                    float(radius_param)
                    if radius_param not in (None, "", "all")
                    else None
                )
            except ValueError:
                raise ValidationError("Invalid latitude, longitude, or radius value.")

            matched = []
            for donation in queryset:
                dist = haversine_km(user_lat, user_lng, float(donation.latitude), float(donation.longitude))
                if radius_km is None or dist <= radius_km:
                    donation.distance_km = round(dist, 2)
                    matched.append(donation)
            matched.sort(key=lambda d: d.distance_km)

            page = self.paginate_queryset(matched)
            if page is not None:
                serializer = self.get_serializer(page, many=True)
                return self.get_paginated_response(serializer.data)
            serializer = self.get_serializer(matched, many=True)
            return Response(serializer.data)

        page = self.paginate_queryset(queryset)
        if page is not None:
            serializer = self.get_serializer(page, many=True)
            return self.get_paginated_response(serializer.data)
        serializer = self.get_serializer(queryset, many=True)
        return Response(serializer.data)

    def perform_create(self, serializer):
        profile = getattr(self.request.user, "restaurant_profile", None)
        if not profile:
            raise ValidationError("Please complete your restaurant profile before creating a donation.")
        donation = serializer.save(
            restaurant=profile,
            pickup_address=serializer.validated_data.get("pickup_address") or profile.address,
            latitude=serializer.validated_data.get("latitude", profile.latitude),
            longitude=serializer.validated_data.get("longitude", profile.longitude),
        )
        record_status_change(
            donation=donation,
            from_status="",
            to_status=FoodDonation.Status.AVAILABLE,
            changed_by=self.request.user,
            note="Donation listing created.",
        )


class NearbyDonationsView(APIView):
    """Dedicated location-based matching endpoint using Haversine formula."""

    permission_classes = [IsAuthenticated]

    def get(self, request):
        expire_overdue_donations()
        lat = request.query_params.get("lat")
        lng = request.query_params.get("lng")
        radius_param = request.query_params.get("radius")
        category = request.query_params.get("category")
        search = request.query_params.get("search")

        if (lat is None or lng is None) and request.user.role == "NGO":
            profile = getattr(request.user, "ngo_profile", None)
            if profile:
                lat = str(profile.latitude)
                lng = str(profile.longitude)
                if radius_param is None:
                    radius_param = str(profile.service_radius_km)

        if lat is None or lng is None:
            return Response(
                {"error": "Latitude and longitude are required (or save them in your NGO profile)."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            ref_lat = float(lat)
            ref_lng = float(lng)
            radius_km = (
                float(radius_param)
                if radius_param is not None
                else float(settings.DEFAULT_SEARCH_RADIUS_KM)
            )
        except ValueError:
            return Response({"error": "Invalid numeric coordinates or radius."}, status=status.HTTP_400_BAD_REQUEST)

        qs = FoodDonation.objects.select_related("restaurant").filter(
            status__in=[
                FoodDonation.Status.AVAILABLE,
                FoodDonation.Status.REQUESTED,
                FoodDonation.Status.APPROVED,
            ],
            available_quantity__gt=0,
            expiry_time__gt=timezone.now(),
        )
        if category:
            qs = qs.filter(category=category.upper())
        if search:
            qs = qs.filter(
                Q(food_name__icontains=search)
                | Q(description__icontains=search)
                | Q(restaurant__name__icontains=search)
            )

        results = []
        for donation in qs:
            dist = haversine_km(ref_lat, ref_lng, float(donation.latitude), float(donation.longitude))
            if dist <= radius_km:
                donation.distance_km = round(dist, 2)
                results.append(donation)

        results.sort(key=lambda d: d.distance_km)
        serializer = FoodDonationSerializer(results, many=True, context={"request": request})
        return Response(
            {
                "center": {"lat": ref_lat, "lng": ref_lng},
                "radius_km": radius_km,
                "count": len(results),
                "results": serializer.data,
            }
        )


class DonationDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset = FoodDonation.objects.select_related("restaurant", "restaurant__user")
    serializer_class = FoodDonationSerializer
    permission_classes = [IsAuthenticated]

    def get_object(self):
        expire_overdue_donations()
        obj = super().get_object()
        # Attach distance for NGOs
        if self.request.user.role == "NGO":
            profile = getattr(self.request.user, "ngo_profile", None)
            if profile:
                obj.distance_km = round(
                    haversine_km(
                        float(profile.latitude),
                        float(profile.longitude),
                        float(obj.latitude),
                        float(obj.longitude),
                    ),
                    2,
                )
        return obj

    def _ensure_owner_or_admin(self, obj):
        user = self.request.user
        if user.role == "ADMIN":
            return
        if user.role != "RESTAURANT" or obj.restaurant.user_id != user.id:
            raise PermissionDenied("You can only modify your own restaurant's donations.")

    def perform_update(self, serializer):
        obj = self.get_object()
        self._ensure_owner_or_admin(obj)
        if obj.status in (FoodDonation.Status.COMPLETED, FoodDonation.Status.EXPIRED, FoodDonation.Status.CANCELLED):
            raise ValidationError(f"Cannot edit a donation that is already {obj.status.lower()}.")
        serializer.save()

    def perform_destroy(self, instance):
        self._ensure_owner_or_admin(instance)
        if instance.requests.filter(
            status__in=[
                DonationRequest.Status.APPROVED,
                DonationRequest.Status.PICKED_UP,
                DonationRequest.Status.COMPLETED,
            ]
        ).exists():
            raise ValidationError(
                "Cannot delete a donation with approved, picked-up, or completed requests. Cancel instead if eligible."
            )
        instance.delete()


class DonationHistoryTimelineView(generics.ListAPIView):
    permission_classes = [IsAuthenticated]
    serializer_class = DonationStatusHistorySerializer

    def get_queryset(self):
        donation_id = self.kwargs["pk"]
        return DonationStatusHistory.objects.filter(donation_id=donation_id).select_related("changed_by")


class DonationCancelView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, pk):
        with transaction.atomic():
            donation = FoodDonation.objects.select_for_update().select_related("restaurant__user").filter(pk=pk).first()
            if not donation:
                return Response({"error": "Donation not found."}, status=status.HTTP_404_NOT_FOUND)
            if request.user.role != "ADMIN" and donation.restaurant.user_id != request.user.id:
                raise PermissionDenied("Only the owning restaurant or admin can cancel this donation.")
            if donation.status in (FoodDonation.Status.COMPLETED, FoodDonation.Status.PICKED_UP, FoodDonation.Status.CANCELLED):
                raise ValidationError(f"Cannot cancel a donation in status {donation.status}.")

            old_status = donation.status
            donation.status = FoodDonation.Status.CANCELLED
            donation.save(update_fields=["status", "updated_at"])
            record_status_change(
                donation=donation,
                from_status=old_status,
                to_status=FoodDonation.Status.CANCELLED,
                changed_by=request.user,
                note=request.data.get("reason", "Donation cancelled by restaurant."),
            )
            active_reqs = donation.requests.select_related("ngo__user").filter(
                status__in=[DonationRequest.Status.REQUESTED, DonationRequest.Status.APPROVED]
            )
            for req in active_reqs:
                req.status = DonationRequest.Status.CANCELLED
                req.rejection_reason = "Donation listing was cancelled."
                req.save(update_fields=["status", "rejection_reason", "updated_at"])
                create_notification(
                    recipient=req.ngo.user,
                    notification_type=Notification.Type.REQUEST_CANCELLED,
                    title="Donation Cancelled",
                    message=f"{donation.food_name} from {donation.restaurant.name} was cancelled.",
                    related_donation_id=donation.id,
                    related_request_id=req.id,
                )
        return Response(FoodDonationSerializer(donation, context={"request": request}).data)


class DonationRequestListCreateView(generics.ListCreateAPIView):
    serializer_class = DonationRequestSerializer

    def get_permissions(self):
        if self.request.method == "POST":
            return [IsAuthenticated(), IsNGO()]
        return [IsAuthenticated()]

    def get_queryset(self):
        expire_overdue_donations()
        user = self.request.user
        qs = DonationRequest.objects.select_related(
            "donation", "donation__restaurant", "donation__restaurant__user", "ngo", "ngo__user"
        )
        if user.role == "NGO":
            profile = getattr(user, "ngo_profile", None)
            if not profile:
                return qs.none()
            qs = qs.filter(ngo=profile)
        elif user.role == "RESTAURANT":
            profile = getattr(user, "restaurant_profile", None)
            if not profile:
                return qs.none()
            qs = qs.filter(donation__restaurant=profile)

        status_filter = self.request.query_params.get("status")
        if status_filter:
            qs = qs.filter(status=status_filter.upper())
        donation_id = self.request.query_params.get("donation")
        if donation_id:
            qs = qs.filter(donation_id=donation_id)
        return qs

    def perform_create(self, serializer):
        profile = getattr(self.request.user, "ngo_profile", None)
        if not profile:
            raise ValidationError("Please complete your NGO profile before requesting donations.")

        with transaction.atomic():
            donation = FoodDonation.objects.select_for_update().select_related(
                "restaurant", "restaurant__user"
            ).get(pk=serializer.validated_data["donation"].pk)

            # Re-validate inside the lock
            if donation.expiry_time <= timezone.now() or donation.status == FoodDonation.Status.EXPIRED:
                raise ValidationError("This donation has expired.")
            if donation.available_quantity < serializer.validated_data["requested_quantity"]:
                raise ValidationError(
                    f"Only {donation.available_quantity} {donation.unit} remaining."
                )

            req = serializer.save(ngo=profile, status=DonationRequest.Status.REQUESTED)
            old_donation_status = donation.status
            if donation.status == FoodDonation.Status.AVAILABLE:
                donation.status = FoodDonation.Status.REQUESTED
                donation.save(update_fields=["status", "updated_at"])
            record_status_change(
                donation=donation,
                donation_request=req,
                from_status=old_donation_status,
                to_status=donation.status,
                changed_by=self.request.user,
                note=f"NGO {profile.organization_name} requested {req.requested_quantity} {donation.unit}.",
            )
            create_notification(
                recipient=donation.restaurant.user,
                notification_type=Notification.Type.NEW_REQUEST,
                title="New Food Donation Request",
                message=(
                    f"{profile.organization_name} requested {req.requested_quantity} {donation.unit} "
                    f"of {donation.food_name}."
                ),
                related_donation_id=donation.id,
                related_request_id=req.id,
            )


class DonationRequestDetailView(generics.RetrieveAPIView):
    queryset = DonationRequest.objects.select_related(
        "donation", "donation__restaurant", "donation__restaurant__user", "ngo", "ngo__user"
    )
    serializer_class = DonationRequestSerializer
    permission_classes = [IsAuthenticated]

    def get_object(self):
        obj = super().get_object()
        user = self.request.user
        if user.role == "ADMIN":
            return obj
        if user.role == "NGO" and obj.ngo.user_id == user.id:
            return obj
        if user.role == "RESTAURANT" and obj.donation.restaurant.user_id == user.id:
            return obj
        raise PermissionDenied("You do not have permission to view this request.")


class ApproveRequestView(APIView):
    permission_classes = [IsAuthenticated, IsRestaurant]

    def post(self, request, pk):
        with transaction.atomic():
            req = (
                DonationRequest.objects.select_for_update()
                .select_related("ngo", "ngo__user", "donation", "donation__restaurant")
                .filter(pk=pk)
                .first()
            )
            if not req:
                return Response({"error": "Request not found."}, status=status.HTTP_404_NOT_FOUND)
            if req.donation.restaurant.user_id != request.user.id:
                raise PermissionDenied("Only the owning restaurant can approve this request.")
            if req.status != DonationRequest.Status.REQUESTED:
                raise ValidationError(f"Only pending requests can be approved (current: {req.status}).")

            donation = FoodDonation.objects.select_for_update().get(pk=req.donation_id)
            if donation.expiry_time <= timezone.now() or donation.status == FoodDonation.Status.EXPIRED:
                donation.status = FoodDonation.Status.EXPIRED
                donation.save(update_fields=["status", "updated_at"])
                raise ValidationError("Cannot approve request because the donation has expired.")
            if donation.available_quantity < req.requested_quantity:
                raise ValidationError(
                    f"Insufficient available quantity ({donation.available_quantity} {donation.unit} left)."
                )

            old_donation_status = donation.status
            donation.available_quantity -= req.requested_quantity
            if donation.available_quantity == 0:
                donation.status = FoodDonation.Status.APPROVED
            donation.save(update_fields=["available_quantity", "status", "updated_at"])

            req.status = DonationRequest.Status.APPROVED
            req.save(update_fields=["status", "updated_at"])

            record_status_change(
                donation=donation,
                donation_request=req,
                from_status=old_donation_status,
                to_status=FoodDonation.Status.APPROVED,
                changed_by=request.user,
                note=(
                    f"Approved {req.requested_quantity} {donation.unit} for {req.ngo.organization_name}. "
                    f"Remaining: {donation.available_quantity} {donation.unit}."
                ),
            )
            create_notification(
                recipient=req.ngo.user,
                notification_type=Notification.Type.REQUEST_APPROVED,
                title="Donation Request Approved!",
                message=(
                    f"Your request for {req.requested_quantity} {donation.unit} of {donation.food_name} "
                    f"from {donation.restaurant.name} has been approved."
                ),
                related_donation_id=donation.id,
                related_request_id=req.id,
            )

            # Auto-reject other pending requests that now exceed remaining quantity
            unfulfillable = donation.requests.select_related("ngo__user").filter(
                status=DonationRequest.Status.REQUESTED,
                requested_quantity__gt=donation.available_quantity,
            )
            for other in unfulfillable:
                other.status = DonationRequest.Status.REJECTED
                other.rejection_reason = "Remaining quantity is no longer sufficient after another approval."
                other.save(update_fields=["status", "rejection_reason", "updated_at"])
                create_notification(
                    recipient=other.ngo.user,
                    notification_type=Notification.Type.REQUEST_REJECTED,
                    title="Request Unable to Be Fulfilled",
                    message=(
                        f"Your request for {other.requested_quantity} {donation.unit} of {donation.food_name} "
                        f"was declined because insufficient quantity remains."
                    ),
                    related_donation_id=donation.id,
                    related_request_id=other.id,
                )

        return Response(DonationRequestSerializer(req, context={"request": request}).data)


class RejectRequestView(APIView):
    permission_classes = [IsAuthenticated, IsRestaurant]

    def post(self, request, pk):
        reason = request.data.get("reason", "").strip()
        with transaction.atomic():
            req = (
                DonationRequest.objects.select_for_update()
                .select_related("ngo__user", "donation", "donation__restaurant")
                .filter(pk=pk)
                .first()
            )
            if not req:
                return Response({"error": "Request not found."}, status=status.HTTP_404_NOT_FOUND)
            if req.donation.restaurant.user_id != request.user.id:
                raise PermissionDenied("Only the owning restaurant can reject this request.")
            if req.status != DonationRequest.Status.REQUESTED:
                raise ValidationError(f"Only pending requests can be rejected (current: {req.status}).")

            req.status = DonationRequest.Status.REJECTED
            req.rejection_reason = reason
            req.save(update_fields=["status", "rejection_reason", "updated_at"])

            donation = FoodDonation.objects.select_for_update().get(pk=req.donation_id)
            has_other_pending = donation.requests.filter(status=DonationRequest.Status.REQUESTED).exists()
            has_approved = donation.requests.filter(status=DonationRequest.Status.APPROVED).exists()
            old_status = donation.status
            if not has_other_pending and not has_approved and donation.available_quantity > 0:
                if donation.expiry_time > timezone.now():
                    donation.status = FoodDonation.Status.AVAILABLE
                    donation.save(update_fields=["status", "updated_at"])

            record_status_change(
                donation=donation,
                donation_request=req,
                from_status=old_status,
                to_status=FoodDonation.Status.REJECTED,
                changed_by=request.user,
                note=f"Rejected request from {req.ngo.organization_name}. {reason}".strip(),
            )
            create_notification(
                recipient=req.ngo.user,
                notification_type=Notification.Type.REQUEST_REJECTED,
                title="Donation Request Rejected",
                message=(
                    f"Your request for {donation.food_name} was rejected."
                    + (f" Reason: {reason}" if reason else "")
                ),
                related_donation_id=donation.id,
                related_request_id=req.id,
            )

        return Response(DonationRequestSerializer(req, context={"request": request}).data)


class CancelRequestView(APIView):
    permission_classes = [IsAuthenticated, IsNGO]

    def post(self, request, pk):
        with transaction.atomic():
            req = (
                DonationRequest.objects.select_for_update()
                .select_related("ngo", "donation", "donation__restaurant__user")
                .filter(pk=pk)
                .first()
            )
            if not req:
                return Response({"error": "Request not found."}, status=status.HTTP_404_NOT_FOUND)
            if req.ngo.user_id != request.user.id:
                raise PermissionDenied("You can only cancel your own requests.")
            if req.status not in (DonationRequest.Status.REQUESTED, DonationRequest.Status.APPROVED):
                raise ValidationError(f"Cannot cancel a request in status {req.status}.")

            was_approved = req.status == DonationRequest.Status.APPROVED
            req.status = DonationRequest.Status.CANCELLED
            req.save(update_fields=["status", "updated_at"])

            donation = FoodDonation.objects.select_for_update().get(pk=req.donation_id)
            old_status = donation.status
            if was_approved:
                donation.available_quantity += req.requested_quantity
                if donation.expiry_time > timezone.now() and donation.status != FoodDonation.Status.CANCELLED:
                    donation.status = FoodDonation.Status.AVAILABLE
                donation.save(update_fields=["available_quantity", "status", "updated_at"])
            elif (
                donation.status == FoodDonation.Status.REQUESTED
                and not donation.requests.filter(status=DonationRequest.Status.REQUESTED).exists()
                and donation.available_quantity > 0
                and donation.expiry_time > timezone.now()
            ):
                donation.status = FoodDonation.Status.AVAILABLE
                donation.save(update_fields=["status", "updated_at"])

            record_status_change(
                donation=donation,
                donation_request=req,
                from_status=old_status,
                to_status=FoodDonation.Status.CANCELLED,
                changed_by=request.user,
                note=f"Cancelled by {req.ngo.organization_name}.",
            )
            create_notification(
                recipient=donation.restaurant.user,
                notification_type=Notification.Type.REQUEST_CANCELLED,
                title="Donation Request Cancelled",
                message=f"{req.ngo.organization_name} cancelled their request for {donation.food_name}.",
                related_donation_id=donation.id,
                related_request_id=req.id,
            )

        return Response(DonationRequestSerializer(req, context={"request": request}).data)


class ConfirmPickupView(APIView):
    """Transition an APPROVED request to PICKED_UP (allowed for owning restaurant or requesting NGO)."""

    permission_classes = [IsAuthenticated]

    def post(self, request, pk):
        with transaction.atomic():
            req = (
                DonationRequest.objects.select_for_update()
                .select_related("ngo__user", "donation", "donation__restaurant__user")
                .filter(pk=pk)
                .first()
            )
            if not req:
                return Response({"error": "Request not found."}, status=status.HTTP_404_NOT_FOUND)
            user = request.user
            is_owner = user.role == "RESTAURANT" and req.donation.restaurant.user_id == user.id
            is_requester = user.role == "NGO" and req.ngo.user_id == user.id
            if not (is_owner or is_requester or user.role == "ADMIN"):
                raise PermissionDenied("Not authorized to confirm pickup for this request.")
            if req.status != DonationRequest.Status.APPROVED:
                raise ValidationError(f"Only approved requests can be marked picked up (current: {req.status}).")

            req.status = DonationRequest.Status.PICKED_UP
            req.picked_up_at = timezone.now()
            req.save(update_fields=["status", "picked_up_at", "updated_at"])

            donation = FoodDonation.objects.select_for_update().get(pk=req.donation_id)
            old_status = donation.status
            if donation.available_quantity == 0 and not donation.requests.filter(
                status=DonationRequest.Status.APPROVED
            ).exists():
                donation.status = FoodDonation.Status.PICKED_UP
                donation.save(update_fields=["status", "updated_at"])

            record_status_change(
                donation=donation,
                donation_request=req,
                from_status=old_status,
                to_status=FoodDonation.Status.PICKED_UP,
                changed_by=user,
                note=f"Pickup confirmed for {req.ngo.organization_name}.",
            )
            target_user = req.ngo.user if is_owner else donation.restaurant.user
            create_notification(
                recipient=target_user,
                notification_type=Notification.Type.PICKUP_CONFIRMED,
                title="Pickup Confirmed",
                message=(
                    f"Pickup of {req.requested_quantity} {donation.unit} of {donation.food_name} "
                    f"has been confirmed."
                ),
                related_donation_id=donation.id,
                related_request_id=req.id,
            )

        return Response(DonationRequestSerializer(req, context={"request": request}).data)


class CompleteRequestView(APIView):
    """Transition a PICKED_UP request to COMPLETED (allowed for owning restaurant or requesting NGO)."""

    permission_classes = [IsAuthenticated]

    def post(self, request, pk):
        with transaction.atomic():
            req = (
                DonationRequest.objects.select_for_update()
                .select_related("ngo__user", "donation", "donation__restaurant__user")
                .filter(pk=pk)
                .first()
            )
            if not req:
                return Response({"error": "Request not found."}, status=status.HTTP_404_NOT_FOUND)
            user = request.user
            is_owner = user.role == "RESTAURANT" and req.donation.restaurant.user_id == user.id
            is_requester = user.role == "NGO" and req.ngo.user_id == user.id
            if not (is_owner or is_requester or user.role == "ADMIN"):
                raise PermissionDenied("Not authorized to complete this request.")
            if req.status != DonationRequest.Status.PICKED_UP:
                raise ValidationError(f"Only picked-up requests can be completed (current: {req.status}).")

            req.status = DonationRequest.Status.COMPLETED
            req.completed_at = timezone.now()
            req.save(update_fields=["status", "completed_at", "updated_at"])

            donation = FoodDonation.objects.select_for_update().get(pk=req.donation_id)
            old_status = donation.status
            open_active = donation.requests.filter(
                status__in=[
                    DonationRequest.Status.REQUESTED,
                    DonationRequest.Status.APPROVED,
                    DonationRequest.Status.PICKED_UP,
                ]
            ).exists()
            if not open_active and (donation.available_quantity == 0 or donation.expiry_time <= timezone.now()):
                donation.status = FoodDonation.Status.COMPLETED
                donation.save(update_fields=["status", "updated_at"])
            elif not open_active and donation.available_quantity == 0:
                donation.status = FoodDonation.Status.COMPLETED
                donation.save(update_fields=["status", "updated_at"])

            record_status_change(
                donation=donation,
                donation_request=req,
                from_status=old_status,
                to_status=FoodDonation.Status.COMPLETED,
                changed_by=user,
                note=f"Delivery completed by {req.ngo.organization_name}.",
            )
            for recipient in (donation.restaurant.user, req.ngo.user):
                create_notification(
                    recipient=recipient,
                    notification_type=Notification.Type.DONATION_COMPLETED,
                    title="Donation Completed!",
                    message=(
                        f"{req.requested_quantity} {donation.unit} of {donation.food_name} "
                        f"has been delivered and marked completed."
                    ),
                    related_donation_id=donation.id,
                    related_request_id=req.id,
                )

        return Response(DonationRequestSerializer(req, context={"request": request}).data)
