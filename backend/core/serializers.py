from django.db import transaction
from rest_framework import serializers
from .models import (
    Patient, Cardiologist, StemiEpisode, PriorMacce,
    PciProcedure, Finding,
    ComorbidityType, PatientComorbidity, SmokingHistory, AlcoholHistory,
    EcgResult, LabResult, TroponinSerial, Echocardiogram,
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


class TroponinSerialSerializer(serializers.ModelSerializer):
    class Meta:
        model = TroponinSerial
        fields = ['id', 'lab_result', 'timestamp', 'absolute_value', 'elevation_above_cutoff_fold']


class LabResultSerializer(serializers.ModelSerializer):
    troponins = TroponinSerialSerializer(many=True, required=False)

    class Meta:
        model = LabResult
        fields = '__all__'

    def create(self, validated_data):
        troponins_data = validated_data.pop('troponins', [])
        lab_result = LabResult.objects.create(**validated_data)
        for troponin_data in troponins_data:
            TroponinSerial.objects.create(lab_result=lab_result, **troponin_data)
        return lab_result


class EchocardiogramSerializer(serializers.ModelSerializer):
    class Meta:
        model = Echocardiogram
        fields = '__all__'


class PciComplicationSerializer(serializers.ModelSerializer):
    class Meta:
        model = PciComplication
        fields = '__all__'


class PciProcedureSerializer(serializers.ModelSerializer):
    complication = PciComplicationSerializer(read_only=True)

    class Meta:
        model = PciProcedure
        fields = "__all__"

    def to_internal_value(self, data):
        removed = {"lesions", "used_ivus", "used_oct", "used_rotational_atherectomy"} & set(data)
        if removed:
            raise serializers.ValidationError({key: "Record lesion and intervention details through /api/findings/." for key in removed})
        return super().to_internal_value(data)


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
    lab_results = LabResultSerializer(many=True, read_only=True)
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


class IntakeTroponinSerializer(serializers.ModelSerializer):
    class Meta:
        model = TroponinSerial
        exclude = ["lab_result"]


class IntakeLabResultSerializer(serializers.ModelSerializer):
    troponins = IntakeTroponinSerializer(many=True, required=False)

    class Meta:
        model = LabResult
        exclude = ["patient"]


class IntakeEchoSerializer(serializers.ModelSerializer):
    class Meta:
        model = Echocardiogram
        exclude = ["patient", "echo_type"]


class IntakeComplicationSerializer(serializers.ModelSerializer):
    class Meta:
        model = PciComplication
        exclude = ["procedure"]


class IntakeProcedureSerializer(PciProcedureSerializer):
    complication = IntakeComplicationSerializer(required=False)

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
    lab_result = IntakeLabResultSerializer(required=False, allow_null=True)
    echo_initial = IntakeEchoSerializer(required=False, allow_null=True)
    echo_follow_up = IntakeEchoSerializer(required=False, allow_null=True)
    procedure = IntakeProcedureSerializer(required=False, allow_null=True)
    outcome = IntakeOutcomeSerializer(required=False, allow_null=True)

    SECTIONS = (
        "comorbidities", "smoking", "alcohol", "episode", "prior_macce", "ecg",
        "lab_result", "echo_initial", "echo_follow_up", "procedure", "outcome",
    )

    class Meta:
        model = Patient
        fields = [
            "id", "initials", "patient_code", "first_name", "last_name",
            "date_of_birth", "age", "sex", "height_cm", "weight_kg",
            "comorbidities", "smoking", "alcohol", "episode", "prior_macce",
            "ecg", "lab_result", "echo_initial", "echo_follow_up",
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

        if "lab_result" in s:
            data = dict(s["lab_result"])
            troponins = data.pop("troponins", None)
            lab = self._upsert_one(LabResult, patient, data)
            if troponins is not None:
                lab.troponins.all().delete()
                for t in troponins:
                    TroponinSerial.objects.create(lab_result=lab, **t)

        if "echo_initial" in s:
            self._upsert_one(Echocardiogram, patient, s["echo_initial"],
                             echo_type=Echocardiogram.EchoType.INITIAL)
        if "echo_follow_up" in s:
            self._upsert_one(Echocardiogram, patient, s["echo_follow_up"],
                             echo_type=Echocardiogram.EchoType.FOLLOW_UP)

        if "procedure" in s:
            data = dict(s["procedure"])
            complication = data.pop("complication", None)
            existing = patient.procedures.order_by("pk").first()
            if existing is None or existing.stemi_episode_id is None:
                data["stemi_episode"] = patient.episodes.order_by("-id").first()
            proc = self._upsert_one(PciProcedure, patient, data)
            if complication is not None:
                PciComplication.objects.update_or_create(procedure=proc, defaults=complication)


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
