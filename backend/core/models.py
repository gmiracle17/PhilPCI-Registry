from decimal import Decimal

from django.conf import settings
from django.core.exceptions import ValidationError
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models

def days_hours(delta):
    if delta is None:
        return None
    total_hours = int(delta.total_seconds() // 3600)
    return divmod(total_hours, 24)


PERCENT = [MinValueValidator(0), MaxValueValidator(100)]

# Patient Information
class Patient(models.Model):
    class Sex(models.TextChoices):
        MALE = "M", "Male"
        FEMALE = "F", "Female"

    patient_code = models.CharField(max_length=30, unique=True)
    initials = models.CharField(max_length=10)
    age = models.PositiveSmallIntegerField(blank=True, null=True, validators=[MaxValueValidator(120)])
    sex = models.CharField(max_length=1, choices=Sex.choices, blank=True)
    height_cm = models.DecimalField(max_digits=5, decimal_places=2, blank=True, null=True)
    weight_kg = models.DecimalField(max_digits=5, decimal_places=2, blank=True, null=True)

    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, blank=True, null=True,
        related_name="patients_entered",
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["patient_code"]

    @property
    def bmi(self):
        if self.height_cm and self.weight_kg and self.height_cm > 0:
            height_m = float(self.height_cm) / 100.0
            return round(float(self.weight_kg) / (height_m ** 2), 2)
        return None

    def __str__(self):
        return f"{self.patient_code} ({self.initials})" if self.initials else self.patient_code

# STEMI Episode
class StemiEpisode(models.Model):
    class KillipClass(models.TextChoices):
        I = "I", "Class I"
        II = "II", "Class II"
        III = "III", "Class III"
        IV = "IV", "Class IV"

    class FunctionalClass(models.TextChoices): 
        I = "I", "Class I"
        II = "II", "Class II"
        III = "III", "Class III"
        IV = "IV", "Class IV"

    patient = models.OneToOneField(Patient, on_delete=models.CASCADE, related_name="episode")

    index_chest_pain_date = models.DateTimeField(blank=True, null=True)
    er_consult_date = models.DateTimeField(blank=True, null=True)
    pci_date = models.DateTimeField(blank=True, null=True, help_text="Date of PCI for IRA")

    # Clinical status
    stemi_wall_involvement = models.CharField(max_length=100, blank=True)
    killip_class = models.CharField(max_length=3, choices=KillipClass.choices, blank=True)
    grace_score = models.PositiveSmallIntegerField(blank=True, null=True)
    heart_failure_functional_class_pre_index_stemi = models.CharField(
        max_length=3, choices=FunctionalClass.choices, blank=True
    )
    active_chest_pain_at_pci = models.BooleanField(blank=True, null=True)

    @property
    def time_between_indexchestpain_erconsult(self):
        if self.er_consult_date and self.index_chest_pain_date:
            return self.er_consult_date - self.index_chest_pain_date
        return None

    @property
    def time_between_indexchestpain_pci(self):
        if self.pci_date and self.index_chest_pain_date:
            return self.pci_date - self.index_chest_pain_date
        return None

    @property
    def chestpain_to_er_days_hours(self):
        return days_hours(self.time_between_indexchestpain_erconsult)

    @property
    def chestpain_to_pci_days_hours(self):
        return days_hours(self.time_between_indexchestpain_pci)

    def clean(self):
        start = self.index_chest_pain_date
        if start and self.er_consult_date and self.er_consult_date < start:
            raise ValidationError({"er_consult_date": "ER consult cannot be before the index chest pain."})
        if start and self.pci_date and self.pci_date < start:
            raise ValidationError({"pci_date": "PCI cannot be before the index chest pain."})

    def __str__(self):
        return f"Index STEMI - {self.patient.patient_code}"

# Comorbidities
class ComorbidityType(models.Model):
    code = models.SlugField(max_length=40, unique=True)
    name = models.CharField(max_length=100, unique=True)
    requires_specify = models.BooleanField(default=False)
    sort_order = models.PositiveSmallIntegerField(default=0)

    class Meta:
        ordering = ["sort_order", "name"]

    def __str__(self):
        return self.name

DEFAULT_COMORBIDITIES = [
    ("diabetes_mellitus", "Diabetes mellitus", False),
    ("hypertension", "Hypertension", False),
    ("gout", "Gout", False),
    ("pre_existing_cardiac_disease", "Pre-existing cardiac disease", True),
    ("kidney_disease", "Kidney disease", True),
    ("concomitant_non_tb_infection", "Concomitant non-TB infection", True),
    ("other", "Other comorbidities", True),
]

class PatientComorbidity(models.Model):
    patient = models.ForeignKey(Patient, on_delete=models.CASCADE, related_name="comorbidities")
    comorbidity = models.ForeignKey(ComorbidityType, on_delete=models.PROTECT, related_name="patient_links")
    details = models.CharField(max_length=200, blank=True, help_text="Specify")

    class Meta:
        verbose_name_plural = "Patient comorbidities"
        constraints = [
            models.UniqueConstraint(fields=["patient", "comorbidity"], name="uniq_patient_comorbidity"),
        ]

    def clean(self):
        if self.comorbidity_id and self.comorbidity.requires_specify and not self.details.strip():
            raise ValidationError({"details": "Please specify."})

    def __str__(self):
        return f"{self.patient.patient_code} - {self.comorbidity.name}"

# Smoking and alcohol History
class SmokingHistory(models.Model):
    class Status(models.TextChoices):
        CURRENT = "current", "Current smoker"
        PAST = "past", "Past smoker"
        NEVER = "never", "Never smoked"

    patient = models.OneToOneField(
        Patient, on_delete=models.CASCADE, primary_key=True, related_name="smoking_history"
    )
    smoking = models.CharField(max_length=10, choices=Status.choices)
    age_started_smoking = models.PositiveSmallIntegerField(blank=True, null=True)
    age_stopped = models.PositiveSmallIntegerField(blank=True, null=True)
    total_packyears_lifetime = models.DecimalField(max_digits=5, decimal_places=1, blank=True, null=True)

    def __str__(self):
        return f"{self.patient.patient_code} - {self.get_smoking_display()}"


class AlcoholHistory(models.Model):
    class Status(models.TextChoices):
        CURRENT = "current", "Current drinker"
        PAST = "past", "Past drinker"
        NEVER = "never", "Never drank"

    patient = models.OneToOneField(
        Patient, on_delete=models.CASCADE, primary_key=True, related_name="alcohol_history"
    )
    alcohol_intake = models.CharField(max_length=10, choices=Status.choices)
    history_of_binge = models.BooleanField(blank=True, null=True)

    def __str__(self):
        return f"{self.patient.patient_code} - {self.get_alcohol_intake_display()}"

# History of MACCE prior to index STEMI
class PriorMacce(models.Model):
    patient = models.OneToOneField(Patient, on_delete=models.CASCADE, related_name="prior_macce")

    prior_mi = models.BooleanField(default=False)
    prior_mi_date = models.DateField(blank=True, null=True)

    rhythm_disorder = models.BooleanField(default=False)
    rhythm_disorder_type = models.CharField(max_length=100, blank=True)
    rhythm_disorder_date = models.DateField(blank=True, null=True)

    cerebrovascular_disease = models.BooleanField(default=False)
    cerebrovascular_disease_date = models.DateField(blank=True, null=True)

    class Meta:
        verbose_name_plural = "Prior MACCE"

    def __str__(self):
        return f"Prior MACCE - {self.patient.patient_code}"

# 12-lead ECG at time of STEMI
class EcgResult(models.Model):
    patient = models.OneToOneField(Patient, on_delete=models.CASCADE, related_name="ecg")
    date_of_ecg = models.DateTimeField(blank=True, null=True)
    rhythm = models.CharField(max_length=100, blank=True)
    qtc_ms = models.PositiveSmallIntegerField(blank=True, null=True)
    qta_ms = models.PositiveSmallIntegerField(blank=True, null=True)
    qrs_ms = models.PositiveSmallIntegerField(blank=True, null=True)
    interpretation = models.TextField(blank=True)

    def __str__(self):
        return f"ECG - {self.patient.patient_code}"

# Lab results  (each test can have multiple results over time - troponin, creatinine, NT-proBNP, lipid profile)
class NtProBnpResult(models.Model):
    patient = models.ForeignKey(Patient, on_delete=models.CASCADE, related_name="nt_probnp_results")
    result_date = models.DateField()
    value_pg_ml = models.DecimalField(max_digits=10, decimal_places=2)

    class Meta:
        ordering = ["result_date"]

    def __str__(self):
        return f"NT-proBNP {self.value_pg_ml} pg/mL ({self.result_date})"


class TroponinResult(models.Model):
    class Assay(models.TextChoices):
        HS_TROPONIN_I = "hs_tni", "hs-Troponin I"
        TROPONIN_I = "tni", "Troponin I"

    patient = models.ForeignKey(Patient, on_delete=models.CASCADE, related_name="troponins")
    assay = models.CharField(max_length=10, choices=Assay.choices, default=Assay.HS_TROPONIN_I)
    result_datetime = models.DateTimeField()
    absolute_value = models.DecimalField(max_digits=10, decimal_places=3)
    elevation_above_cutoff_fold = models.DecimalField(max_digits=8, decimal_places=2, blank=True, null=True)

    class Meta:
        ordering = ["result_datetime"]

    def __str__(self):
        return f"Troponin {self.absolute_value} at {self.result_datetime}"


class CreatinineResult(models.Model):
    patient = models.ForeignKey(Patient, on_delete=models.CASCADE, related_name="creatinine_results")
    result_datetime = models.DateTimeField()
    value_mg_dl = models.DecimalField(max_digits=5, decimal_places=2)

    class Meta:
        ordering = ["result_datetime"]

    def __str__(self):
        return f"Creatinine {self.value_mg_dl} mg/dL ({self.result_datetime})"


class EgfrResult(models.Model):
    patient = models.ForeignKey(Patient, on_delete=models.CASCADE, related_name="egfr_results")
    result_date = models.DateField()
    value = models.DecimalField(max_digits=5, decimal_places=2)

    class Meta:
        ordering = ["result_date"]
        verbose_name = "eGFR result"

    def __str__(self):
        return f"eGFR {self.value} ({self.result_date})"


class LipidProfile(models.Model):
    _CHOL = Decimal("38.67")
    _TG = Decimal("88.57")
    _CONVERSIONS = (
        ("total_cholesterol", _CHOL),
        ("triglycerides", _TG),
        ("ldl", _CHOL),
        ("vldl", _CHOL),
        ("hdl", _CHOL),
    )

    patient = models.ForeignKey(Patient, on_delete=models.CASCADE, related_name="lipid_profiles")
    result_datetime = models.DateTimeField()

    total_cholesterol_mg_dl = models.DecimalField(max_digits=6, decimal_places=2, blank=True, null=True)
    total_cholesterol_mmol_l = models.DecimalField(max_digits=6, decimal_places=2, blank=True, null=True)
    triglycerides_mg_dl = models.DecimalField(max_digits=6, decimal_places=2, blank=True, null=True)
    triglycerides_mmol_l = models.DecimalField(max_digits=6, decimal_places=2, blank=True, null=True)
    ldl_mg_dl = models.DecimalField(max_digits=6, decimal_places=2, blank=True, null=True)
    ldl_mmol_l = models.DecimalField(max_digits=6, decimal_places=2, blank=True, null=True)
    vldl_mg_dl = models.DecimalField(max_digits=6, decimal_places=2, blank=True, null=True)
    vldl_mmol_l = models.DecimalField(max_digits=6, decimal_places=2, blank=True, null=True)
    hdl_mg_dl = models.DecimalField(max_digits=6, decimal_places=2, blank=True, null=True)
    hdl_mmol_l = models.DecimalField(max_digits=6, decimal_places=2, blank=True, null=True)

    class Meta:
        ordering = ["result_datetime"]

    def save(self, *args, **kwargs):
        cent = Decimal("0.01")
        for base, factor in self._CONVERSIONS:
            mg, mmol = f"{base}_mg_dl", f"{base}_mmol_l"
            mg_val, mmol_val = getattr(self, mg), getattr(self, mmol)
            if mg_val is not None and mmol_val is None:
                setattr(self, mmol, (Decimal(mg_val) / factor).quantize(cent))
            elif mmol_val is not None and mg_val is None:
                setattr(self, mg, (Decimal(mmol_val) * factor).quantize(cent))
        super().save(*args, **kwargs)

    def __str__(self):
        return f"Lipid profile {self.patient.patient_code} ({self.result_datetime})"

# 2D echocardiography (can add one initial and multiple follow-up per patient)
class Echocardiogram(models.Model):
    class EchoType(models.TextChoices):
        INITIAL = "INITIAL", "Initial"
        FOLLOW_UP = "FOLLOW_UP", "Follow-up"

    patient = models.ForeignKey(Patient, on_delete=models.CASCADE, related_name="echocardiograms")
    echo_type = models.CharField(max_length=10, choices=EchoType.choices)

    not_performed = models.BooleanField(default=False, help_text="e.g. no follow-up echo done")
    not_performed_reason = models.CharField(max_length=200, blank=True, help_text="Specify if none")

    date_of_echo = models.DateField(blank=True, null=True)
    ef_percent = models.DecimalField(max_digits=5, decimal_places=2, blank=True, null=True, validators=PERCENT)
    wall_motion_abnormalities = models.BooleanField(blank=True, null=True)
    lavi = models.DecimalField(max_digits=5, decimal_places=2, blank=True, null=True)  # mL/m2
    significant_valvular_disease = models.BooleanField(blank=True, null=True)
    lvmi = models.DecimalField(max_digits=5, decimal_places=2, blank=True, null=True)  # g/m2
    diastolic_dysfunction = models.BooleanField(blank=True, null=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=["patient", "echo_type"], name="uniq_patient_echo_type"),
        ]

    def __str__(self):
        return f"{self.get_echo_type_display()} echo - {self.patient.patient_code}"

# Interventional procedure
class PciProcedure(models.Model):
    patient = models.OneToOneField(Patient, on_delete=models.CASCADE, related_name="procedure")
    performed_at = models.DateTimeField(blank=True, null=True)

    ira_revascularized = models.BooleanField(default=False)
    lmca_notes = models.TextField(blank=True)
    lad_notes = models.TextField(blank=True)
    diagonal_disease_notes = models.TextField(blank=True)
    lcx_notes = models.TextField(blank=True)
    om_disease_notes = models.TextField(blank=True)
    rca_notes = models.TextField(blank=True)

    syntax_score_post_ptca_ira = models.DecimalField(max_digits=5, decimal_places=2, blank=True, null=True)
    with_revascularization_non_culprit = models.BooleanField(default=False)
    date_of_non_ira_revascularization = models.DateField(blank=True, null=True)
    non_ira_revascularized = models.CharField(max_length=200, blank=True)

    def save(self, *args, **kwargs):
        if self.performed_at is None:
            episode = getattr(self.patient, "episode", None)
            if episode is not None and episode.pci_date:
                self.performed_at = episode.pci_date
        super().save(*args, **kwargs)

    def __str__(self):
        return f"PCI - {self.patient.patient_code}"

# PCI complications
class PciComplication(models.Model):
    class Type4Mi(models.TextChoices):
        T4A = "4a", "Type 4A"
        T4B = "4b", "Type 4B"
        T4C = "4c", "Type 4C"

    procedure = models.OneToOneField(PciProcedure, on_delete=models.CASCADE, related_name="complication")
    developed_complications = models.BooleanField(default=False)

    cin_requiring_dialysis = models.BooleanField(default=False)
    cin_not_requiring_dialysis = models.BooleanField(default=False)
    femoral_pseudoaneurysm = models.BooleanField(default=False)
    retroperitoneal_hematoma = models.BooleanField(default=False)
    radial_dissection = models.BooleanField(default=False)
    other_access_complications = models.CharField(max_length=200, blank=True)

    type_4a_4b_4c_mi = models.CharField(max_length=2, choices=Type4Mi.choices, blank=True)
    pci_related_stroke = models.BooleanField(default=False)
    death_during_pci = models.BooleanField(default=False)
    other_complications = models.TextField(blank=True)

    def __str__(self):
        return f"PCI complications - {self.procedure.patient.patient_code}"

# Outcome
class PatientOutcome(models.Model):
    patient = models.OneToOneField(Patient, on_delete=models.CASCADE, related_name="outcome")

    developed_new_onset_macce = models.BooleanField(default=False)
    macce_acs = models.BooleanField(default=False)
    macce_new_onset_af = models.BooleanField(default=False)
    macce_cerebrovascular_disease = models.BooleanField(default=False)
    macce_bleed = models.BooleanField(default=False)
    macce_infarct = models.BooleanField(default=False)
    macce_new_onset_heart_failure = models.BooleanField(default=False)

    procedural_mortality = models.BooleanField(default=False)
    date_of_death = models.DateField(blank=True, null=True)
    icod = models.CharField(max_length=255, blank=True)  # Immediate cause of death
    acod = models.CharField(max_length=255, blank=True)  # Antecedent cause of death
    ucod = models.CharField(max_length=255, blank=True)  # Underlying cause of death
    ccod = models.CharField(max_length=255, blank=True)  # Contributory cause of death

    def __str__(self):
        return f"Outcome - {self.patient.patient_code}"

# Coronary findings
class Finding(models.Model):
    class Segment(models.TextChoices):
        LMCA = "LMCA", "Left Main Coronary Artery"
        LAD = "LAD", "Left Anterior Descending"
        D1 = "D1", "Major Diagonal 1"
        LCX = "LCX", "Left Circumflex Artery"
        OM = "OM", "Major Obtuse Marginal"
        RCA = "RCA", "Right Coronary Artery"
        PLA = "PLA", "Posterolateral Artery"
        PDA = "PDA", "Posterior Descending Artery"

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
        SEMI_COMPLIANT_BALLOON = "semi-compliant-balloon", "Semi-compliant balloon"
        NON_COMPLIANT_BALLOON = "non-compliant-balloon", "Non-compliant balloon"
        DRUG_ELUTING_STENT = "drug-eluting-stent", "Drug-eluting stent"
        DRUG_ELUTING_BALLOON = "drug-eluting-balloon", "Drug-eluting balloon"

    id = models.CharField(max_length=64, primary_key=True)
    patient = models.ForeignKey(Patient, on_delete=models.CASCADE, related_name="findings")

    segment = models.CharField(max_length=4, choices=Segment.choices)
    lesion_type = models.CharField(max_length=2, choices=LesionType.choices)
    lesion_length_mm = models.FloatField(validators=[MinValueValidator(0)])
    stenosis_percent = models.FloatField(validators=PERCENT)
    calcification = models.CharField(max_length=10, choices=Calcification.choices)
    notes = models.TextField(blank=True)

    intervention_performed = models.BooleanField(default=False)
    device_type = models.CharField(max_length=30, choices=DeviceType.choices, blank=True)
    device_diameter_mm = models.FloatField(blank=True, null=True, validators=[MinValueValidator(0)])
    device_length_mm = models.FloatField(blank=True, null=True, validators=[MinValueValidator(0)])

    ivus = models.BooleanField(default=False)  # Intravascular ultrasound
    oct = models.BooleanField(default=False)  # Optical coherence tomography
    rotational_atherectomy = models.BooleanField(default=False)
    orbital_atherectomy = models.BooleanField(default=False)
    intravascular_lithotripsy = models.BooleanField(default=False)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["created_at"]

    def clean(self):
        if not self.intervention_performed and (
            self.device_type or self.device_diameter_mm or self.device_length_mm
        ):
            raise ValidationError("Device details were entered but 'intervention performed' is No.")

    def __str__(self):
        return f"Finding {self.id} ({self.get_segment_display()})"