from django.contrib import admin
from django.urls import include, path
from accounts.views import HealthView, LoginView, RefreshView

urlpatterns = [
    path("admin/", admin.site.urls),
    path("health/", HealthView.as_view(), name="health"),
    path("api/auth/login/", LoginView.as_view(), name="auth-login"),
    path("api/auth/refresh/", RefreshView.as_view(), name="auth-refresh"),
    path("api/", include("accounts.urls")),
    path("api/", include("warehouse.urls")),
]
