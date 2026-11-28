from rest_framework.permissions import BasePermission

from accounts.models import User


class IsActiveAuthenticated(BasePermission):
    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
            and request.user.is_active
        )


class IsAdminRole(IsActiveAuthenticated):
    def has_permission(self, request, view):
        return super().has_permission(request, view) and request.user.role == User.Role.ADMIN


class IsAdminOrTechnician(IsActiveAuthenticated):
    def has_permission(self, request, view):
        return super().has_permission(request, view) and request.user.role in {
            User.Role.ADMIN,
            User.Role.TECHNICIAN,
        }


class IsAdminOrAuditor(IsActiveAuthenticated):
    def has_permission(self, request, view):
        return super().has_permission(request, view) and request.user.role in {
            User.Role.ADMIN,
            User.Role.AUDITOR,
        }
