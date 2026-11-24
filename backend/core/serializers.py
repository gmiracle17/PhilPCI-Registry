from django.db import transaction
from rest_framework import serializers
from .models import (
    Patient, Cardiologist, StemiEpisode, PriorMacce,
    PciProcedure, Finding,
    ComorbidityType, PatientComorbidity, SmokingHistory, AlcoholHistory,
    EcgResult, ntProBNPResults, TroponinResults, CreatinineResults, EgfrResults, LipidProfileResults, Echocardiogram,
    PciComplication, PatientOutcome
)

class CardiologistSerializer(serializers.ModelSerializer):
    class Meta:
        model = Cardiologist
        fields = '__all__'


class PatientComorbiditySerializer(serializers.ModelSerializer):
    comorbidity_name = serializers.ReadOnlyField(source='comorbidity.name')

    class Meta:
        model = PatientComorbidity
        fields = ['id', 'patient', 'comorbidity', 'comorbidity_name', 'details']


class ComorbidityTypeSerializer(serializers.ModelSerializer):
    class Meta:
        model = ComorbidityType
        fields = '__all__'


class SmokingHistorySerializer(serializers.ModelSerializer):
    class Meta:
        model = SmokingHistory
        fields = '__all__'


class AlcoholHistorySerializer(serializers.ModelSerializer):
    class Meta:
        model = AlcoholHistory
        fields = '__all__'

class PriorMacceSerializer(serializers.ModelSerializer):
    class Meta:
        model = PriorMacce
        fields = '__all__'


class EcgResultSerializer(serializers.ModelSerializer):
    class Meta:
        model = EcgResult
        fields = '__all__'


class NtProBNPResultsSerializer(serializers.ModelSerializer):
    class Meta:
        model = ntProBNPResults
        fields = '__all__'

class TroponinResultsSerializer(serializers.ModelSerializer):
    class Meta:
        model = TroponinResults
        fields = '__all__'

class CreatinineResultsSerializer(serializers.ModelSerializer):
    class Meta:
        model = CreatinineResults
        fields = '__all__'

class EgfrResultsSerializer(serializers.ModelSerializer):
    class Meta:
        model = EgfrResults
        fields = '__all__'

class LipidProfileResultsSerializer(serializers.ModelSerializer):
    class Meta:
        model = LipidProfileResults
        fields = '__all__'

class EchocardiogramSerializer(serializers.ModelSerializer):
    class Meta:
        model = Echocardiogram
        fields = '__all__'


class PciComplicationSerializer(serializers.ModelSerializer):
    class Meta:
        model = PciComplication
        fields = '__all__'


class PciProcedureSerializer(serializers.ModelSerializer):
    class Meta:
        model = PciProcedure
        fields = '__all__'


class StemiEpisodeSerializer(serializers.ModelSerializer):
    time_between_indexchestpain_erconsult = serializers.ReadOnlyField()
    time_between_indexchestpain_pci = serializers.ReadOnlyField()

    class Meta:
        model = StemiEpisode
        fields = '__all__'


class PatientOutcomeSerializer(serializers.ModelSerializer):
    class Meta:
        model = PatientOutcome
        fields = '__all__'

class PatientSerializer(serializers.ModelSerializer):
    bmi = serializers.ReadOnlyField()
    episodes = StemiEpisodeSerializer(many=True, read_only=True)
    procedures = PciProcedureSerializer(many=True, read_only=True)
    comorbidities = PatientComorbiditySerializer(many=True, read_only=True)
    smoking_history = SmokingHistorySerializer(read_only=True)
    alcohol_history = AlcoholHistorySerializer(read_only=True)
    prior_macce_records = PriorMacceSerializer(many=True, read_only=True)
    ecg_results = EcgResultSerializer(many=True, read_only=True)
    ntProBNPResults = NtProBNPResultsSerializer(many=True, read_only=True)
    troponin_results = TroponinResultsSerializer(many=True, read_only=True)
    creatinine_results = CreatinineResultsSerializer(many=True, read_only=True)
    egfr_results = EgfrResultsSerializer(many=True, read_only=True)
    lipid_profile_results = LipidProfileResultsSerializer(many=True, read_only=True)
    echocardiograms = EchocardiogramSerializer(many=True, read_only=True)
    outcomes = PatientOutcomeSerializer(many=True, read_only=True)

    class Meta:
        model = Patient
        fields = "__all__"

# ---------------------------------------------------------------------------
# Patient data collection form (write path)
#
# One POST/PUT/PATCH to /api/patients/ saves the patient AND every form
# section. Sections are optional; a section that is omitted or null is left
# untouched. Responses use the regular PatientSerializer shape.
# ---------------------------------------------------------------------------

class IntakeComorbiditySerializer(serializers.Serializer):
    name = serializers.CharField(max_length=100)
    details = serializers.CharField(max_length=100, required=False, allow_blank=True, allow_null=True)


class IntakeEpisodeSerializer(serializers.ModelSerializer):
    class Meta:
        model = StemiEpisode
        exclude = ["patient"]


class IntakeSmokingSerializer(serializers.ModelSerializer):
    class Meta:
        model = SmokingHistory
        exclude = ["patient"]


class IntakeAlcoholSerializer(serializers.ModelSerializer):
    class Meta:
        model = AlcoholHistory
        exclude = ["patient"]


class IntakePriorMacceSerializer(serializers.ModelSerializer):
    class Meta:
        model = PriorMacce
        exclude = ["patient"]


class IntakeEcgSerializer(serializers.ModelSerializer):
    class Meta:
        model = EcgResult
        exclude = ["patient"]

class IntakeNtProBNPSerializer(serializers.ModelSerializer):
    class Meta:
        model = ntProBNPResults
        exclude = ["patient"]

class IntakeTroponinSerializer(serializers.ModelSerializer):
    class Meta:
        model = TroponinResults
        exclude = ["patient"]

class IntakeCreatinineSerializer(serializers.ModelSerializer):
    class Meta:
        model = CreatinineResults
        exclude = ["patient"]

class IntakeEgfrSerializer(serializers.ModelSerializer):
    class Meta:
        model = EgfrResults
        exclude = ["patient"]

class IntakeLipidProfileSerializer(serializers.ModelSerializer):
    class Meta:
        model = LipidProfileResults
        exclude = ["patient"]

class IntakeEchoSerializer(serializers.ModelSerializer):
    class Meta:
        model = Echocardiogram
        exclude = ["patient", "echo_type"]


class IntakeComplicationSerializer(serializers.ModelSerializer):
    class Meta:
        model = PciComplication
        exclude = ["patient"]


class IntakeProcedureSerializer(PciProcedureSerializer):
    class Meta:
        model = PciProcedure
        exclude = ["patient", "stemi_episode"]


class IntakeOutcomeSerializer(serializers.ModelSerializer):
    class Meta:
        model = PatientOutcome
        exclude = ["patient"]


class PatientIntakeSerializer(serializers.ModelSerializer):
    comorbidities = IntakeComorbiditySerializer(many=True, required=False)
    smoking = IntakeSmokingSerializer(required=False, allow_null=True)
    alcohol = IntakeAlcoholSerializer(required=False, allow_null=True)
    episode = IntakeEpisodeSerializer(required=False, allow_null=True)
    prior_macce = IntakePriorMacceSerializer(required=False, allow_null=True)
    ecg = IntakeEcgSerializer(required=False, allow_null=True)
    ntprobnp = IntakeNtProBNPSerializer(required=False, allow_null=True)
    troponin = IntakeTroponinSerializer(required=False, allow_null=True)
    creatinine = IntakeCreatinineSerializer(required=False, allow_null=True)
    egfr = IntakeEgfrSerializer(required=False, allow_null=True)
    lipid_profile = IntakeLipidProfileSerializer(required=False, allow_null=True)
    echo_initial = IntakeEchoSerializer(required=False, allow_null=True)
    echo_follow_up = IntakeEchoSerializer(required=False, allow_null=True)
    procedure = IntakeProcedureSerializer(required=False, allow_null=True)
    outcome = IntakeOutcomeSerializer(required=False, allow_null=True)

    SECTIONS = (
        "comorbidities", "smoking", "alcohol", "episode", "prior_macce", "ecg",
        "ntprobnp", "troponin", "creatinine", "egfr", "lipid_profile", "echo_initial", "echo_follow_up", "procedure", "outcome",
    )

    class Meta:
        model = Patient
        fields = [
            "id", "initials", "patient_code", "age", "sex", "height_cm", "weight_kg",
            "comorbidities", "smoking", "alcohol", "episode", "prior_macce",
            "ecg", "ntprobnp", "troponin", "creatinine", "egfr", "lipid_profile", "echo_initial", "echo_follow_up",
            "procedure", "outcome",
        ]

    @transaction.atomic
    def create(self, validated_data):
        sections = self._pop_sections(validated_data)
        patient = Patient.objects.create(**validated_data)
        self._save_sections(patient, sections)
        return patient

    @transaction.atomic
    def update(self, instance, validated_data):
        sections = self._pop_sections(validated_data)
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        instance.save()
        self._save_sections(instance, sections)
        return instance

    def to_representation(self, instance):
        fresh = Patient.objects.get(pk=instance.pk)
        return PatientSerializer(fresh, context=self.context).data

    def _pop_sections(self, validated_data):
        return {
            name: validated_data.pop(name)
            for name in self.SECTIONS
            if name in validated_data and validated_data[name] is not None
        }

    @staticmethod
    def _upsert_one(model, patient, data, **lookup):
        obj = model.objects.filter(patient=patient, **lookup).first()
        if obj is None:
            return model.objects.create(patient=patient, **lookup, **data)
        for attr, value in data.items():
            setattr(obj, attr, value)
        obj.save()
        return obj

    def _save_sections(self, patient, s):
        if "comorbidities" in s:
            patient.comorbidities.all().delete()
            for item in s["comorbidities"]:
                ctype, _ = ComorbidityType.objects.get_or_create(name=item["name"].strip())
                PatientComorbidity.objects.update_or_create(
                    patient=patient, comorbidity=ctype,
                    defaults={"details": item.get("details")},
                )

        if "procedure" in s:
            procedure_data = s["procedure"]
            stemi_episode_data = procedure_data.pop("stemi_episode", None)
            if stemi_episode_data:
                episode = self._upsert_one(StemiEpisode, patient, stemi_episode_data)
                procedure_data["stemi_episode"] = episode
            self._upsert_one(PciProcedure, patient, procedure_data)

        if "complication" in s:
            self._upsert_one(PciComplication, patient, s["complication"])

        if "smoking" in s:
            SmokingHistory.objects.update_or_create(patient=patient, defaults=s["smoking"])
        if "alcohol" in s:
            AlcoholHistory.objects.update_or_create(patient=patient, defaults=s["alcohol"])

        if "episode" in s:
            self._upsert_one(StemiEpisode, patient, s["episode"])
        if "prior_macce" in s:
            self._upsert_one(PriorMacce, patient, s["prior_macce"])
        if "ecg" in s:
            self._upsert_one(EcgResult, patient, s["ecg"])
        if "outcome" in s:
            self._upsert_one(PatientOutcome, patient, s["outcome"])

        if "ntprobnp" in s:
            self._upsert_one(ntProBNPResults, patient, s["ntprobnp"])
        if "troponin" in s:
            self._upsert_one(TroponinResults, patient, s["troponin"])
        if "creatinine" in s:
            self._upsert_one(CreatinineResults, patient, s["creatinine"])
        if "egfr" in s:
            self._upsert_one(EgfrResults, patient, s["egfr"])
        if "lipid_profile" in s:
            self._upsert_one(LipidProfileResults, patient, s["lipid_profile"])

        if "echo_initial" in s:
            self._upsert_one(Echocardiogram, patient, s["echo_initial"],
                             echo_type=Echocardiogram.EchoType.INITIAL)
        if "echo_follow_up" in s:
            self._upsert_one(Echocardiogram, patient, s["echo_follow_up"],
                             echo_type=Echocardiogram.EchoType.FOLLOW_UP)

class FindingInterventionSerializer(serializers.Serializer):
    performed = serializers.BooleanField(source="intervention_performed")
    deviceType = serializers.ChoiceField(
        choices=Finding.DeviceType.choices, source="device_type", allow_blank=True, default=""
    )
    deviceDiameterMm = serializers.FloatField(source="device_diameter_mm", min_value=0, allow_null=True, default=None)
    deviceLengthMm = serializers.FloatField(source="device_length_mm", min_value=0, allow_null=True, default=None)
    ivus = serializers.BooleanField()
    oct = serializers.BooleanField()
    rotationalAtherectomy = serializers.BooleanField(source="rotational_atherectomy")
    orbitalAtherectomy = serializers.BooleanField(source="orbital_atherectomy")
    intravascularLithotripsy = serializers.BooleanField(source="intravascular_lithotripsy")


class FindingSerializer(serializers.ModelSerializer):
    id = serializers.CharField(max_length=64)
    patientId = serializers.PrimaryKeyRelatedField(
        source="patient", queryset=Patient.objects.all(), required=False, allow_null=True
    )
    segmentId = serializers.IntegerField(source="segment_id", min_value=1, max_value=11)
    lesionType = serializers.ChoiceField(choices=Finding.LesionType.choices, source="lesion_type")
    lesionLengthMm = serializers.FloatField(source="lesion_length_mm", min_value=0)
    stenosisPercent = serializers.FloatField(source="stenosis_percent", min_value=0, max_value=100)
    calcification = serializers.ChoiceField(choices=Finding.Calcification.choices)
    notes = serializers.CharField(allow_blank=True, default="")
    intervention = FindingInterventionSerializer(source="*")
    createdAt = serializers.DateTimeField(source="created_at", read_only=True)
    updatedAt = serializers.DateTimeField(source="updated_at", read_only=True)

    class Meta:
        model = Finding
        fields = [
            "id", "patientId", "segmentId", "lesionType", "lesionLengthMm", "stenosisPercent",
            "calcification", "notes", "intervention", "createdAt", "updatedAt",
        ]

    def validate(self, attrs):
        current = self.instance
        performed = attrs.get("intervention_performed", getattr(current, "intervention_performed", False))
        if not performed:
            for field in ("device_type", "device_diameter_mm", "device_length_mm"):
                value = attrs.get(field, getattr(current, field, None))
                if value not in (None, ""):
                    raise serializers.ValidationError({"intervention": "Device details require an intervention to be performed."})
        return attrs
