from rest_framework import serializers
from .models import Finding, Patient, PciProcedure, Lesion, Intervention


class InterventionSerializer(serializers.ModelSerializer):
    class Meta:
        model = Intervention
        exclude = ["lesion"]


class LesionSerializer(serializers.ModelSerializer):
    interventions = InterventionSerializer(many=True, required=False)

    class Meta:
        model = Lesion
        exclude = ["procedure"]


class PciProcedureSerializer(serializers.ModelSerializer):
    lesions = LesionSerializer(many=True, required=False)

    class Meta:
        model = PciProcedure
        fields = "__all__"

    def create(self, validated_data):
        lesions = validated_data.pop("lesions", [])
        procedure = PciProcedure.objects.create(**validated_data)
        for lesion_data in lesions:
            interventions = lesion_data.pop("interventions", [])
            lesion = Lesion.objects.create(procedure=procedure, **lesion_data)
            for i in interventions:
                Intervention.objects.create(lesion=lesion, **i)
        return procedure


class PatientSerializer(serializers.ModelSerializer):
    class Meta:
        model = Patient
        fields = "__all__"


class FindingInterventionSerializer(serializers.Serializer):
    # defaults make an omitted field reset to empty when a finding is edited
    performed = serializers.BooleanField(source="intervention_performed")
    deviceType = serializers.ChoiceField(
        choices=Finding.DeviceType.choices, source="device_type", allow_blank=True, default=""
    )
    deviceDiameterMm = serializers.FloatField(source="device_diameter_mm", allow_null=True, default=None)
    deviceLengthMm = serializers.FloatField(source="device_length_mm", allow_null=True, default=None)
    ivus = serializers.BooleanField()
    oct = serializers.BooleanField()
    rotationalAtherectomy = serializers.BooleanField(source="rotational_atherectomy")
    orbitalAtherectomy = serializers.BooleanField(source="orbital_atherectomy")
    intravascularLithotripsy = serializers.BooleanField(source="intravascular_lithotripsy")


class FindingSerializer(serializers.ModelSerializer):
    id = serializers.CharField(max_length=64)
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
            "id", "segmentId", "lesionType", "lesionLengthMm", "stenosisPercent",
            "calcification", "notes", "intervention", "createdAt", "updatedAt",
        ]