from rest_framework.permissions import BasePermission


class IsRestaurant(BasePermission):
    message = "Only restaurant accounts can perform this action."

    def has_permission(self, request, view):
        return bool(request.user and request.user.is_authenticated and request.user.role == "RESTAURANT")


class IsNGO(BasePermission):
    message = "Only NGO accounts can perform this action."

    def has_permission(self, request, view):
        return bool(request.user and request.user.is_authenticated and request.user.role == "NGO")


class IsAdminRole(BasePermission):
    message = "Only administrator accounts can perform this action."

    def has_permission(self, request, view):
        return bool(request.user and request.user.is_authenticated and request.user.role == "ADMIN")


class IsRestaurantOrAdmin(BasePermission):
    message = "Only restaurants or administrators can perform this action."

    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
            and request.user.role in ("RESTAURANT", "ADMIN")
        )


class IsNGOOrAdmin(BasePermission):
    message = "Only NGOs or administrators can perform this action."

    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
            and request.user.role in ("NGO", "ADMIN")
        )
