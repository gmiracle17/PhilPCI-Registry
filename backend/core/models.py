from django.core.validators import MaxValueValidator
from django.db import models


class Patient(models.Model):
    initials = models.CharField(max_length=10)
    patient_code = models.CharField(max_length=30, unique=True)
    age = models.PositiveSmallIntegerField(null=True, blank=True)
    sex = models.CharField(max_length=1, choices=[("M", "Male"), ("F", "Female")], blank=True)

    def __str__(self):
        return self.patient_code


class PciProcedure(models.Model):
    patient = models.ForeignKey(Patient, related_name="procedures", on_delete=models.CASCADE)
    performed_at = models.DateTimeField()
    interventional_cardiologist = models.CharField(max_length=100, blank=True)
    used_ivus = models.BooleanField(default=False)
    used_oct = models.BooleanField(default=False)
    used_rotational_atherectomy = models.BooleanField(default=False)


class Segment(models.TextChoices):
    LMS = "LMS", "Left Main"
    LAD = "LAD", "Left Anterior Descending"
    D1 = "D1", "Major Diagonal 1"
    D2 = "D2", "Major Diagonal 2"
    LCX = "LCX", "Left Circumflex"
    OM1 = "OM1", "Major Obtuse Marginal 1"
    OM2 = "OM2", "Major Obtuse Marginal 2"
    RCA = "RCA", "Right Coronary Artery"
    PLA = "PLA", "Posterolateral Artery"
    PDA = "PDA", "Posterior Descending Artery"


class Lesion(models.Model):
    class LesionType(models.TextChoices):
        A = "A", "A"
        B = "B", "B"
        C = "C", "C"

    procedure = models.ForeignKey(PciProcedure, related_name="lesions", on_delete=models.CASCADE)
    segment = models.CharField(max_length=3, choices=Segment.choices)
    lesion_type = models.CharField(max_length=1, choices=LesionType.choices)
    length_mm = models.DecimalField(max_digits=5, decimal_places=1)
    percent_stenosis = models.PositiveSmallIntegerField(
        null=True, blank=True, validators=[MaxValueValidator(100)]
    )
    calcification = models.CharField(max_length=20, blank=True)


class Intervention(models.Model):
    class Kind(models.TextChoices):
        SEMI_COMPLIANT_BALLOON = "SCB", "Semi-compliant balloon"
        NON_COMPLIANT_BALLOON = "NCB", "Non-compliant balloon"
        DRUG_ELUTING_STENT = "DES", "Drug-eluting stent"
        DRUG_ELUTING_BALLOON = "DEB", "Drug-eluting balloon"

    lesion = models.ForeignKey(Lesion, related_name="interventions", on_delete=models.CASCADE)
    kind = models.CharField(max_length=3, choices=Kind.choices)
    device_type = models.CharField(max_length=100, blank=True)
    diameter_mm = models.DecimalField(max_digits=4, decimal_places=2, null=True, blank=True)
    length_mm = models.DecimalField(max_digits=5, decimal_places=1, null=True, blank=True)
    final_stent_mla = models.DecimalField(max_digits=5, decimal_places=2, null=True, blank=True)


class Finding(models.Model):
    class LesionType(models.TextChoices):
        A = "A", "A"
        B1 = "B1", "B1"
        B2 = "B2", "B2"
        C = "C", "C"

    class Calcification(models.TextChoices):
        NONE = "none", "None"
        MILD = "mild", "Mild"
        MODERATE = "moderate", "Moderate"
        SEVERE = "severe", "Severe"

    class DeviceType(models.TextChoices):
        BALLOON = "balloon", "Balloon"
        DRUG_ELUTING_STENT = "drug-eluting-stent", "Drug-eluting stent"
        BARE_METAL_STENT = "bare-metal-stent", "Bare-metal stent"
        OTHER = "other", "Other"

    id = models.CharField(primary_key=True, max_length=64)  # the app creates the id
    segment_id = models.PositiveSmallIntegerField()
    lesion_type = models.CharField(max_length=2, choices=LesionType.choices)
    lesion_length_mm = models.FloatField()
    stenosis_percent = models.FloatField()
    calcification = models.CharField(max_length=10, choices=Calcification.choices)
    notes = models.TextField(blank=True)

    intervention_performed = models.BooleanField(default=False)
    device_type = models.CharField(max_length=20, choices=DeviceType.choices, blank=True)
    device_diameter_mm = models.FloatField(null=True, blank=True)
    device_length_mm = models.FloatField(null=True, blank=True)
    ivus = models.BooleanField(default=False)
    oct = models.BooleanField(default=False)
    rotational_atherectomy = models.BooleanField(default=False)
    orbital_atherectomy = models.BooleanField(default=False)
    intravascular_lithotripsy = models.BooleanField(default=False)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["created_at"]