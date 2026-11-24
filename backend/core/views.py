from datetime import date, datetime, timedelta

import openpyxl
from django.http import HttpResponse
from django.utils import timezone
from openpyxl.cell.cell import ILLEGAL_CHARACTERS_RE
from openpyxl.styles import Font
from openpyxl.utils import get_column_letter
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from .models import (
    Finding, Patient, PciProcedure, Cardiologist, StemiEpisode,
    PriorMacce, ComorbidityType, PatientComorbidity, SmokingHistory,
    AlcoholHistory, EcgResult, ntProBNPResults, TroponinResults, CreatinineResults, EgfrResults,
    LipidProfileResults,
    Echocardiogram, PciComplication, PatientOutcome
)
from .serializers import (
    FindingSerializer, PatientSerializer, PatientIntakeSerializer, PciProcedureSerializer,
    CardiologistSerializer, StemiEpisodeSerializer, PriorMacceSerializer,
    ComorbidityTypeSerializer, PatientComorbiditySerializer,
    SmokingHistorySerializer, AlcoholHistorySerializer, EcgResultSerializer,
    NtProBNPResultsSerializer, TroponinResultsSerializer, CreatinineResultsSerializer, EgfrResultsSerializer,
    LipidProfileResultsSerializer, EchocardiogramSerializer,
    PciComplicationSerializer, PatientOutcomeSerializer
)


# ---------------------------------------------------------------------------
# Excel export helpers
# ---------------------------------------------------------------------------

_LABELS = {
    "nt_probnp_pg_ml": "NT-proBNP (pg/mL)",
    "egfr": "eGFR",
    "type_4a_4b_4c_mi": "Type 4A/4B/4C MI",
    "syntax_score_post_ptca_ira": "SYNTAX score after PTCA of IRA",
    "heart_failure_functional_class_pre_index_stemi": "Heart failure functional class (pre-index STEMI)",
    "active_chest_pain_at_pci": "Active chest pain at PCI",
    "concomitant_nontb_infection": "Concomitant non-TB infection",
    "smoking": "Smoking status",
    "alcohol_intake": "Alcohol intake status",
}
_WORDS = {
    "ldl": "LDL", "hdl": "HDL", "vldl": "VLDL", "lavi": "LAVI", "lvmi": "LVMI", "ef": "EF",
    "ecg": "ECG", "qtc": "QTc", "qta": "QTa", "qrs": "QRS", "ira": "IRA", "cin": "CIN",
    "pci": "PCI", "mi": "MI", "macce": "MACCE", "acs": "ACS", "af": "AF", "icod": "ICOD",
    "acod": "ACOD", "ucod": "UCOD", "ccod": "CCOD", "ivus": "IVUS", "oct": "OCT",
    "lmca": "LMCA", "lad": "LAD", "lcx": "LCX", "rca": "RCA", "om": "OM", "er": "ER",
    "stemi": "STEMI", "bmi": "BMI", "grace": "GRACE", "id": "ID",
}
_UNITS = [
    ("mg dl", "(mg/dL)"), ("mmol l", "(mmol/L)"), ("pg ml", "(pg/mL)"), ("percent", "(%)"),
    ("ms", "(ms)"), ("mm", "(mm)"), ("cm", "(cm)"), ("kg", "(kg)"),
]


def _label(name):
    if name in _LABELS:
        return _LABELS[name]
    text, unit = name.replace("_", " "), ""
    for suffix, pretty in _UNITS:
        if text.endswith(" " + suffix):
            text, unit = text[: -len(suffix) - 1], " " + pretty
            break
    words = [_WORDS.get(word, word) for word in text.split(" ")]
    if words[0] == text.split(" ")[0]:
        words[0] = words[0].capitalize()
    return " ".join(words) + unit


def _fields(model, skip=()):
    return [
        f for f in model._meta.concrete_fields
        if not f.primary_key and not f.is_relation and f.name not in skip
    ]


def _value(obj, field):
    if field.choices:
        return getattr(obj, f"get_{field.name}_display")()
    return getattr(obj, field.name)


def _cell(value):
    if isinstance(value, bool):
        return "Yes" if value else "No"
    if isinstance(value, datetime):
        return timezone.make_naive(value) if timezone.is_aware(value) else value
    if isinstance(value, timedelta):
        return round(value.total_seconds() / 3600, 1)
    if isinstance(value, str):
        return ILLEGAL_CHARACTERS_RE.sub("", value)
    return value


def _style(ws):
    for cell in ws[1]:
        cell.font = Font(bold=True)
    ws.freeze_panes = "A2"
    for index, column in enumerate(ws.columns, start=1):
        longest = max((len(str(c.value)) for c in column if c.value is not None), default=8)
        ws.column_dimensions[get_column_letter(index)].width = min(max(longest + 2, 10), 45)


def _add_sheet(wb, title, queryset, fields, patient_of, lead=(), extra=()):
    """One sheet per data group; every row starts with the patient code and initials."""
    ws = wb.create_sheet(title)
    ws.append(
        ["Patient code", "Initials"]
        + [name for name, _ in lead]
        + [_label(f.name) for f in fields]
        + [name for name, _ in extra]
    )
    for obj in queryset:
        patient = patient_of(obj)
        row = [patient.patient_code if patient else "", patient.initials if patient else ""]
        row += [_cell(read(obj)) for _, read in lead]
        row += [_cell(_value(obj, f)) for f in fields]
        row += [_cell(read(obj)) for _, read in extra]
        ws.append(row)
        for cell in ws[ws.max_row]:  # keep user text that starts with "=" as text, not a formula
            if isinstance(cell.value, str) and cell.value.startswith("="):
                cell.data_type = "s"
    _style(ws)


def _one_to_one_columns(attr, model):
    def reader(field):
        def read(patient):
            related = getattr(patient, attr, None)
            return _value(related, field) if related is not None else None
        return read
    return [(_label(f.name), reader(f)) for f in _fields(model)]


class PatientViewSet(viewsets.ModelViewSet):
    queryset = Patient.objects.all().prefetch_related(
        "episodes", "procedures", "comorbidities", "prior_macce_records",
        "ecg_results", "nt_pro_bnp_results", "troponin_results", "creatinine_results", "egfr_results", "lipid_profile_results", "echocardiograms", "outcomes"
    ).select_related("smoking_history", "alcohol_history")
    serializer_class = PatientSerializer

    def get_serializer_class(self):
        if self.action in ("create", "update", "partial_update"):
            return PatientIntakeSerializer
        return PatientSerializer

    @action(detail=False, methods=["get"], url_path="export/excel")
    def export_excel(self, request):
        """All registry data as one workbook (a sheet per data group). ?patient=<id> limits it to one patient."""
        pid = request.query_params.get("patient")
        if pid is not None and not pid.isdigit():
            return Response({"patient": ["Must be a numeric patient id."]}, status=status.HTTP_400_BAD_REQUEST)

        def scoped(queryset, lookup):
            return queryset.filter(**{lookup: int(pid)}) if pid else queryset

        by_patient = lambda obj: obj.patient  # noqa: E731
        order = ("patient__patient_code", "pk")
        wb = openpyxl.Workbook()
        wb.remove(wb.active)

        _add_sheet(
            wb, "Patients",
            scoped(Patient.objects.select_related("smoking_history", "alcohol_history").order_by("patient_code"), "pk"),
            _fields(Patient, skip=("patient_code", "initials")),
            lambda obj: obj,
            extra=[("BMI", lambda obj: obj.bmi)]
            + _one_to_one_columns("smoking_history", SmokingHistory)
            + _one_to_one_columns("alcohol_history", AlcoholHistory),
        )
        _add_sheet(
            wb, "Episodes", scoped(StemiEpisode.objects.select_related("patient").order_by(*order), "patient_id"),
            _fields(StemiEpisode), by_patient,
            extra=[
                ("Hours: chest pain to ER consult", lambda obj: obj.time_between_indexchestpain_erconsult),
                ("Hours: chest pain to PCI", lambda obj: obj.time_between_indexchestpain_pci),
            ],
        )
        _add_sheet(
            wb, "Comorbidities",
            scoped(PatientComorbidity.objects.select_related("patient", "comorbidity").order_by(*order), "patient_id"),
            _fields(PatientComorbidity), by_patient, lead=[("Comorbidity", lambda obj: obj.comorbidity.name)],
        )
        _add_sheet(
            wb, "Prior MACCE", scoped(PriorMacce.objects.select_related("patient").order_by(*order), "patient_id"),
            _fields(PriorMacce), by_patient,
        )
        _add_sheet(
            wb, "ECG", scoped(EcgResult.objects.select_related("patient").order_by(*order), "patient_id"),
            _fields(EcgResult), by_patient,
        )
        _add_sheet(
            wb, "NT-proBNP", scoped(ntProBNPResults.objects.select_related("patient").order_by(*order), "patient_id"),
            _fields(ntProBNPResults), by_patient,
        )
        _add_sheet(
            wb, "Troponin", scoped(TroponinResults.objects.select_related("patient").order_by(*order), "patient_id"),
            _fields(TroponinResults), by_patient,
        )
        _add_sheet(
            wb, "Creatinine", scoped(CreatinineResults.objects.select_related("patient").order_by(*order), "patient_id"),
            _fields(CreatinineResults), by_patient,
        )
        _add_sheet(
            wb, "eGFR", scoped(EgfrResults.objects.select_related("patient").order_by(*order), "patient_id"),
            _fields(EgfrResults), by_patient,
        )
        _add_sheet(
            wb, "Lipid Profile", scoped(LipidProfileResults.objects.select_related("patient").order_by(*order), "patient_id"),
            _fields(LipidProfileResults), by_patient,
        )
        _add_sheet(
            wb, "Echo", scoped(Echocardiogram.objects.select_related("patient").order_by(*order), "patient_id"),
            _fields(Echocardiogram), by_patient,
        )
        _add_sheet(
            wb, "Procedures", scoped(PciProcedure.objects.select_related("patient").order_by(*order), "patient_id"),
            _fields(PciProcedure), by_patient,
        )
        _add_sheet(
            wb, "Complications",
            scoped(PciComplication.objects.select_related("procedure__patient").order_by(
                "procedure__patient__patient_code", "pk"), "procedure__patient_id"),
            _fields(PciComplication), lambda obj: obj.procedure.patient,
            lead=[("Procedure date and time", lambda obj: obj.procedure.performed_at)],
        )
        _add_sheet(
            wb, "Outcomes", scoped(PatientOutcome.objects.select_related("patient").order_by(*order), "patient_id"),
            _fields(PatientOutcome), by_patient,
        )
        _add_sheet(
            wb, "Findings",
            scoped(Finding.objects.select_related("patient").order_by("patient__patient_code", "created_at"), "patient_id"),
            _fields(Finding), by_patient, lead=[("Finding ID", lambda obj: obj.id)],
        )

        today = date.today().isoformat()
        filename = f"philpci-patient-{pid}-{today}.xlsx" if pid else f"philpci-registry-{today}.xlsx"
        response = HttpResponse(
            content_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        )
        response["Content-Disposition"] = f'attachment; filename="{filename}"'
        wb.save(response)
        return response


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

class NtProBNPResultsViewSet(viewsets.ModelViewSet):
    queryset = ntProBNPResults.objects.all()
    serializer_class = NtProBNPResultsSerializer


class TroponinResultsViewSet(viewsets.ModelViewSet):
    queryset = TroponinResults.objects.all()
    serializer_class = TroponinResultsSerializer


class CreatinineResultsViewSet(viewsets.ModelViewSet):
    queryset = CreatinineResults.objects.all()
    serializer_class = CreatinineResultsSerializer


class EgfrResultsViewSet(viewsets.ModelViewSet):
    queryset = EgfrResults.objects.all()
    serializer_class = EgfrResultsSerializer


class LipidProfileResultsViewSet(viewsets.ModelViewSet):
    queryset = LipidProfileResults.objects.all()
    serializer_class = LipidProfileResultsSerializer


class EchocardiogramViewSet(viewsets.ModelViewSet):
    queryset = Echocardiogram.objects.all()
    serializer_class = EchocardiogramSerializer


class PciProcedureViewSet(viewsets.ModelViewSet):
    queryset = PciProcedure.objects.select_related("complication", "patient", "stemi_episode")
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

    def get_queryset(self):
        queryset = super().get_queryset()
        patient = self.request.query_params.get("patient")
        return queryset.filter(patient_id=patient) if patient and patient.isdigit() else queryset

    def update(self, request, *args, **kwargs):
        instance = self.get_queryset().filter(pk=kwargs["pk"]).first()
        data = {**request.data, "id": kwargs["pk"]}
        serializer = self.get_serializer(instance, data=data, partial=kwargs.get("partial", False) and instance is not None)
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