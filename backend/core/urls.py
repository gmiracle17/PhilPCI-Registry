from rest_framework.routers import DefaultRouter
from .views import FindingViewSet, PatientViewSet, PciProcedureViewSet

router = DefaultRouter()
router.register("patients", PatientViewSet)
router.register("procedures", PciProcedureViewSet)
router.register("findings", FindingViewSet)
urlpatterns = router.urls