import openpyxl
from django.http import HttpResponse
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from .models import (
    Finding, Patient, PciProcedure, Cardiologist, StemiEpisode,
    PriorMacce, ComorbidityType, PatientComorbidity, SmokingHistory,
    AlcoholHistory, EcgResult, LabResult, TroponinSerial,
    Echocardiogram, PciComplication, PatientOutcome
)
from .serializers import (
    FindingSerializer, PatientSerializer, PciProcedureSerializer,
    CardiologistSerializer, StemiEpisodeSerializer, PriorMacceSerializer,
    ComorbidityTypeSerializer, PatientComorbiditySerializer,
    SmokingHistorySerializer, AlcoholHistorySerializer, EcgResultSerializer,
    LabResultSerializer, TroponinSerialSerializer, EchocardiogramSerializer,
    PciComplicationSerializer, PatientOutcomeSerializer
)


class PatientViewSet(viewsets.ModelViewSet):
    queryset = Patient.objects.all().prefetch_related(
        "episodes", "procedures", "comorbidities", "prior_macce_records",
        "ecg_results", "lab_results", "echocardiograms", "outcomes"
    ).select_related("smoking_history", "alcohol_history")
    serializer_class = PatientSerializer


class CardiologistViewSet(viewsets.ModelViewSet):
    queryset = Cardiologist.objects.all()
    serializer_class = CardiologistSerializer


class StemiEpisodeViewSet(viewsets.ModelViewSet):
    queryset = StemiEpisode.objects.all().select_related("patient", "cardiologist")
    serializer_class = StemiEpisodeSerializer


class PriorMacceViewSet(viewsets.ModelViewSet):
    queryset = PriorMacce.objects.all()
    serializer_class = PriorMacceSerializer


class ComorbidityTypeViewSet(viewsets.ModelViewSet):
    queryset = ComorbidityType.objects.all()
    serializer_class = ComorbidityTypeSerializer


class PatientComorbidityViewSet(viewsets.ModelViewSet):
    queryset = PatientComorbidity.objects.all().select_related("patient", "comorbidity")
    serializer_class = PatientComorbiditySerializer


class SmokingHistoryViewSet(viewsets.ModelViewSet):
    queryset = SmokingHistory.objects.all()
    serializer_class = SmokingHistorySerializer


class AlcoholHistoryViewSet(viewsets.ModelViewSet):
    queryset = AlcoholHistory.objects.all()
    serializer_class = AlcoholHistorySerializer


class EcgResultViewSet(viewsets.ModelViewSet):
    queryset = EcgResult.objects.all()
    serializer_class = EcgResultSerializer


class LabResultViewSet(viewsets.ModelViewSet):
    queryset = LabResult.objects.all().prefetch_related("troponins")
    serializer_class = LabResultSerializer


class TroponinSerialViewSet(viewsets.ModelViewSet):
    queryset = TroponinSerial.objects.all()
    serializer_class = TroponinSerialSerializer


class EchocardiogramViewSet(viewsets.ModelViewSet):
    queryset = Echocardiogram.objects.all()
    serializer_class = EchocardiogramSerializer


class PciProcedureViewSet(viewsets.ModelViewSet):
    queryset = PciProcedure.objects.prefetch_related("lesions__interventions").select_related("complication")
    serializer_class = PciProcedureSerializer


class PciComplicationViewSet(viewsets.ModelViewSet):
    queryset = PciComplication.objects.all()
    serializer_class = PciComplicationSerializer


class PatientOutcomeViewSet(viewsets.ModelViewSet):
    queryset = PatientOutcome.objects.all()
    serializer_class = PatientOutcomeSerializer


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

    @action(detail=False, methods=["get"], url_path="export/excel")
    def export_excel(self, request):
        wb = openpyxl.Workbook()
        ws = wb.active
        ws.title = "Findings Summary"

        headers = [
            "Finding ID",
            "Segment ID",
            "Lesion Type",
            "Lesion Length (mm)",
            "Stenosis (%)",
            "Calcification",
            "Notes",
            "Intervention Performed",
            "Device Type",
            "Device Diameter (mm)",
            "Device Length (mm)",
            "IVUS",
            "OCT",
            "Rotational Atherectomy",
            "Orbital Atherectomy",
            "Intravascular Lithotripsy",
            "Created At",
        ]
        ws.append(headers)

        for finding in self.get_queryset():
            ws.append([
                finding.id,
                finding.segment_id,
                finding.lesion_type,
                finding.lesion_length_mm,
                finding.stenosis_percent,
                finding.calcification,
                finding.notes,
                "Yes" if finding.intervention_performed else "No",
                finding.device_type,
                finding.device_diameter_mm,
                finding.device_length_mm,
                "Yes" if finding.ivus else "No",
                "Yes" if finding.oct else "No",
                "Yes" if finding.rotational_atherectomy else "No",
                "Yes" if finding.orbital_atherectomy else "No",
                "Yes" if finding.intravascular_lithotripsy else "No",
                finding.created_at.strftime("%Y-%m-%d %H:%M:%S") if finding.created_at else "",
            ])

        response = HttpResponse(
            content_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        )
        response["Content-Disposition"] = 'attachment; filename="coronary_findings.xlsx"'

        wb.save(response)
        return response