from django.urls import path
from rest_framework.routers import DefaultRouter
from . import auth_views
from .views import FindingViewSet, PatientViewSet, PciProcedureViewSet

router = DefaultRouter()
router.register("patients", PatientViewSet)
router.register("procedures", PciProcedureViewSet)
router.register("findings", FindingViewSet)
urlpatterns = [
    path("auth/status/", auth_views.auth_status),
    path("auth/setup/", auth_views.setup),
    path("auth/login/", auth_views.login),
    path("auth/logout/", auth_views.logout),
    path("auth/users/", auth_views.users),
    path("auth/users/<int:user_id>/password/", auth_views.reset_password),
] + router.urls