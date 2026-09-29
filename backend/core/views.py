from rest_framework import status, viewsets
from rest_framework.response import Response

from .models import Finding, Patient, PciProcedure
from .serializers import FindingSerializer, PatientSerializer, PciProcedureSerializer


class PatientViewSet(viewsets.ModelViewSet):
    queryset = Patient.objects.all()
    serializer_class = PatientSerializer


class PciProcedureViewSet(viewsets.ModelViewSet):
    queryset = PciProcedure.objects.prefetch_related("lesions__interventions")
    serializer_class = PciProcedureSerializer


class FindingViewSet(viewsets.ModelViewSet):
    queryset = Finding.objects.all()
    serializer_class = FindingSerializer

    def update(self, request, *args, **kwargs):
        instance = self.get_queryset().filter(pk=kwargs["pk"]).first()
        data = {**request.data, "id": kwargs["pk"]}
        serializer = self.get_serializer(instance, data=data)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        code = status.HTTP_200_OK if instance else status.HTTP_201_CREATED
        return Response(serializer.data, status=code)