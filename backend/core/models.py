from django.db import models
from django.core.validators import MaxValueValidator


class Patient(models.Model):
    class Sex(models.TextChoices):
        MALE = 'M', 'Male'
        FEMALE = 'F', 'Female'
        OTHER = 'O', 'Other'

    initials = models.CharField(max_length=10, blank=True)
    patient_code = models.CharField(max_length=30, unique=True)
    first_name = models.CharField(max_length=50, blank=True)
    last_name = models.CharField(max_length=50, blank=True)
    date_of_birth = models.DateField(blank=True, null=True)
    age = models.PositiveSmallIntegerField(blank=True, null=True)
    sex = models.CharField(max_length=1, choices=Sex.choices, blank=True)
    
    height_cm = models.DecimalField(max_digits=5, decimal_places=2, blank=True, null=True)
    weight_kg = models.DecimalField(max_digits=5, decimal_places=2, blank=True, null=True)

    @property
    def bmi(self):
        if self.height_cm and self.weight_kg and self.height_cm > 0:
            height_m = float(self.height_cm) / 100.0
            return round(float(self.weight_kg) / (height_m ** 2), 2)
        return None

    def __str__(self):
        return f"{self.patient_code} ({self.first_name} {self.last_name})"


class Cardiologist(models.Model):
    first_name = models.CharField(max_length=50, blank=True)
    last_name = models.CharField(max_length=50, blank=True)

    def __str__(self):
        return f"Dr. {self.first_name} {self.last_name}".strip()


class StemiEpisode(models.Model):
    class KillipClass(models.TextChoices):
        I = 'I', 'Class I'
        II = 'II', 'Class II'
        III = 'III', 'Class III'
        IV = 'IV', 'Class IV'

    patient = models.ForeignKey(Patient, on_delete=models.CASCADE, related_name='episodes')
    cardiologist = models.ForeignKey(
        Cardiologist, 
        on_delete=models.SET_NULL, 
        blank=True, 
        null=True, 
        related_name='episodes'
    )
    index_chest_pain_date = models.DateTimeField(blank=True, null=True)
    er_consult_date = models.DateTimeField(blank=True, null=True)
    pci_date = models.DateTimeField(blank=True, null=True)
    
    stemi_wall_involvement = models.CharField(max_length=100, blank=True)
    killip_class = models.CharField(max_length=5, choices=KillipClass.choices, blank=True)
    grace_score = models.IntegerField(blank=True, null=True)
    heart_failure_functional_class_pre_index_stemi = models.CharField(max_length=50, blank=True)
    active_chest_pain_at_pci = models.BooleanField(default=False, blank=True, null=True)
    concomitant_nontb_infection = models.CharField(max_length=50, blank=True)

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

    def __str__(self):
        return f"STEMI Episode for Patient #{self.patient.patient_code}"


class PriorMacce(models.Model):
    patient = models.ForeignKey(Patient, on_delete=models.CASCADE, related_name='prior_macce_records')
    prior_mi = models.BooleanField(default=False)
    prior_mi_date = models.DateField(blank=True, null=True)
    
    rhythm_disorder = models.BooleanField(default=False)
    rhythm_disorder_type = models.CharField(max_length=100, blank=True)
    rhythm_disorder_date = models.DateField(blank=True, null=True)
    
    cerebrovascular_disease = models.BooleanField(default=False)
    cerebrovascular_disease_date = models.DateField(blank=True, null=True)

    def __str__(self):
        return f"Prior MACCE - Patient {self.patient.patient_code}"


class PciProcedure(models.Model):
    patient = models.ForeignKey(Patient, on_delete=models.CASCADE, related_name='procedures')
    stemi_episode = models.ForeignKey(
        StemiEpisode, 
        on_delete=models.SET_NULL, 
        blank=True, 
        null=True, 
        related_name='pci_procedures'
    )
    performed_at = models.DateTimeField()
    interventional_cardiologist = models.CharField(max_length=100, blank=True)
    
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

    used_ivus = models.BooleanField(default=False)
    used_oct = models.BooleanField(default=False)
    used_rotational_atherectomy = models.BooleanField(default=False)

    def __str__(self):
        return f"PCI for {self.patient.patient_code} at {self.performed_at}"


class Lesion(models.Model):
    class Segment(models.TextChoices):
        LMS = 'LMS', 'Left Main'
        LAD = 'LAD', 'Left Anterior Descending'
        D1 = 'D1', 'Major Diagonal 1'
        D2 = 'D2', 'Major Diagonal 2'
        LCX = 'LCX', 'Left Circumflex'
        OM1 = 'OM1', 'Major Obtuse Marginal 1'
        OM2 = 'OM2', 'Major Obtuse Marginal 2'
        RCA = 'RCA', 'Right Coronary Artery'
        PLA = 'PLA', 'Posterolateral Artery'
        PDA = 'PDA', 'Posterior Descending Artery'

    class LesionType(models.TextChoices):
        A = 'A', 'A'
        B = 'B', 'B'
        C = 'C', 'C'

    procedure = models.ForeignKey(PciProcedure, on_delete=models.CASCADE, related_name='lesions')
    segment = models.CharField(max_length=3, choices=Segment.choices)
    lesion_type = models.CharField(max_length=1, choices=LesionType.choices)
    length_mm = models.DecimalField(max_digits=5, decimal_places=1)
    percent_stenosis = models.PositiveSmallIntegerField(
        blank=True, 
        null=True, 
        validators=[MaxValueValidator(100)]
    )
    calcification = models.CharField(max_length=20, blank=True)

    def __str__(self):
        return f"Lesion in {self.segment} ({self.lesion_type})"


class Intervention(models.Model):
    class Kind(models.TextChoices):
        SCB = 'SCB', 'Semi-compliant balloon'
        NCB = 'NCB', 'Non-compliant balloon'
        DES = 'DES', 'Drug-eluting stent'
        DEB = 'DEB', 'Drug-eluting balloon'

    lesion = models.ForeignKey(Lesion, on_delete=models.CASCADE, related_name='interventions')
    kind = models.CharField(max_length=3, choices=Kind.choices)
    device_type = models.CharField(max_length=100, blank=True)
    diameter_mm = models.DecimalField(max_digits=4, decimal_places=2, blank=True, null=True)
    length_mm = models.DecimalField(max_digits=5, decimal_places=1, blank=True, null=True)
    final_stent_mla = models.DecimalField(max_digits=5, decimal_places=2, blank=True, null=True)

    def __str__(self):
        return f"{self.kind} on Lesion #{self.lesion_id}"


class Finding(models.Model):
    class LesionType(models.TextChoices):
        A = 'A', 'A'
        B1 = 'B1', 'B1'
        B2 = 'B2', 'B2'
        C = 'C', 'C'

    class Calcification(models.TextChoices):
        NONE = 'none', 'None'
        MILD = 'mild', 'Mild'
        MODERATE = 'moderate', 'Moderate'
        SEVERE = 'severe', 'Severe'

    class DeviceType(models.TextChoices):
        BALLOON = 'balloon', 'Balloon'
        DRUG_ELUTING_STENT = 'drug-eluting-stent', 'Drug-eluting stent'
        BARE_METAL_STENT = 'bare-metal-stent', 'Bare-metal stent'
        OTHER = 'other', 'Other'

    id = models.CharField(max_length=64, primary_key=True)
    patient = models.ForeignKey(
        Patient, on_delete=models.CASCADE, null=True, blank=True, related_name='findings'
    )
    segment_id = models.PositiveSmallIntegerField()
    lesion_type = models.CharField(max_length=2, choices=LesionType.choices)
    lesion_length_mm = models.FloatField()
    stenosis_percent = models.FloatField()
    calcification = models.CharField(max_length=10, choices=Calcification.choices)
    notes = models.TextField(blank=True)
    intervention_performed = models.BooleanField(default=False)
    device_type = models.CharField(max_length=20, choices=DeviceType.choices, blank=True)
    device_diameter_mm = models.FloatField(blank=True, null=True)
    device_length_mm = models.FloatField(blank=True, null=True)
    ivus = models.BooleanField(default=False)
    oct = models.BooleanField(default=False)
    rotational_atherectomy = models.BooleanField(default=False)
    orbital_atherectomy = models.BooleanField(default=False)
    intravascular_lithotripsy = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['created_at']

    def __str__(self):
        return f"Finding {self.id} (Segment {self.segment_id})"


class ComorbidityType(models.Model):
    name = models.CharField(max_length=100, unique=True)

    def __str__(self):
        return self.name


class PatientComorbidity(models.Model):
    patient = models.ForeignKey(Patient, on_delete=models.CASCADE, related_name='comorbidities')
    comorbidity = models.ForeignKey(ComorbidityType, on_delete=models.CASCADE)
    details = models.CharField(max_length=100, blank=True, null=True)

    class Meta:
        unique_together = ('patient', 'comorbidity')
        verbose_name_plural = 'Patient comorbidities'

    def __str__(self):
        return f"{self.patient.patient_code} - {self.comorbidity.name}"


class SmokingHistory(models.Model):
    class SmokingStatus(models.TextChoices):
        CURRENT = 'Current Smoker', 'Current Smoker'
        PAST = 'Past Smoker', 'Past Smoker'
        NEVER = 'Never Smoked', 'Never Smoked'

    patient = models.OneToOneField(
        Patient, 
        on_delete=models.CASCADE, 
        primary_key=True, 
        related_name='smoking_history'
    )
    smoking = models.CharField(max_length=20, choices=SmokingStatus.choices)
    age_started_smoking = models.IntegerField(blank=True, null=True)
    age_stopped = models.IntegerField(blank=True, null=True)
    total_packyears_lifetime = models.IntegerField(blank=True, null=True)

    def __str__(self):
        return f"{self.patient.patient_code} - {self.smoking}"


class AlcoholHistory(models.Model):
    class AlcoholIntakeStatus(models.TextChoices):
        CURRENT = 'Current Drinker', 'Current Drinker'
        PAST = 'Past Drinker', 'Past Drinker'
        NEVER = 'Never Drank', 'Never Drank'

    patient = models.OneToOneField(
        Patient, 
        on_delete=models.CASCADE, 
        primary_key=True, 
        related_name='alcohol_history'
    )
    alcohol_intake = models.CharField(max_length=20, choices=AlcoholIntakeStatus.choices)
    history_of_binge = models.IntegerField(blank=True, null=True)

    def __str__(self):
        return f"{self.patient.patient_code} - {self.alcohol_intake}"


class EcgResult(models.Model):
    patient = models.ForeignKey(Patient, on_delete=models.CASCADE, related_name='ecg_results')
    date_of_ecg = models.DateTimeField(blank=True, null=True)
    rhythm = models.CharField(max_length=100, blank=True)
    qtc_ms = models.IntegerField(blank=True, null=True)
    qta_ms = models.IntegerField(blank=True, null=True)
    qrs_ms = models.IntegerField(blank=True, null=True)
    interpretation = models.TextField(blank=True)

    def __str__(self):
        return f"ECG for {self.patient.patient_code} on {self.date_of_ecg}"


class LabResult(models.Model):
    patient = models.ForeignKey(Patient, on_delete=models.CASCADE, related_name='lab_results')
    result_datetime = models.DateTimeField()
    
    nt_probnp_pg_ml = models.DecimalField(max_digits=10, decimal_places=2, blank=True, null=True)
    
    creatinine_mg_dl = models.DecimalField(max_digits=5, decimal_places=2, blank=True, null=True)
    egfr = models.DecimalField(max_digits=5, decimal_places=2, blank=True, null=True)
    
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

    def __str__(self):
        return f"Lab Result for {self.patient.patient_code} at {self.result_datetime}"


class TroponinSerial(models.Model):
    lab_result = models.ForeignKey(LabResult, on_delete=models.CASCADE, related_name='troponins')
    timestamp = models.DateTimeField()
    absolute_value = models.DecimalField(max_digits=8, decimal_places=3)
    elevation_above_cutoff_fold = models.DecimalField(max_digits=6, decimal_places=2, blank=True, null=True)

    def __str__(self):
        return f"Troponin {self.absolute_value} at {self.timestamp}"


class Echocardiogram(models.Model):
    class EchoType(models.TextChoices):
        INITIAL = 'INITIAL', 'Initial'
        FOLLOW_UP = 'FOLLOW_UP', 'Follow-up'

    patient = models.ForeignKey(Patient, on_delete=models.CASCADE, related_name='echocardiograms')
    echo_type = models.CharField(max_length=10, choices=EchoType.choices)
    date_of_echo = models.DateField(blank=True, null=True)
    
    ef_percent = models.DecimalField(max_digits=5, decimal_places=2, blank=True, null=True)
    wall_motion_abnormalities = models.BooleanField(default=False)
    lavi = models.DecimalField(max_digits=5, decimal_places=2, blank=True, null=True)
    significant_valvular_disease = models.BooleanField(default=False)
    lvmi = models.DecimalField(max_digits=5, decimal_places=2, blank=True, null=True)
    diastolic_dysfunction = models.BooleanField(default=False)

    def __str__(self):
        return f"{self.get_echo_type_display()} Echo for {self.patient.patient_code}"


class PciComplication(models.Model):
    procedure = models.OneToOneField(PciProcedure, on_delete=models.CASCADE, related_name='complication')
    developed_complications = models.BooleanField(default=False)
    
    cin_requiring_dialysis = models.BooleanField(default=False)
    cin_not_requiring_dialysis = models.BooleanField(default=False)
    
    femoral_pseudoaneurysm = models.BooleanField(default=False)
    retroperitoneal_hematoma = models.BooleanField(default=False)
    radial_dissection = models.BooleanField(default=False)
    other_access_complications = models.CharField(max_length=200, blank=True)
    
    type_4a_4b_4c_mi = models.CharField(max_length=100, blank=True)
    pci_related_stroke = models.BooleanField(default=False)
    death_during_pci = models.BooleanField(default=False)
    other_complications = models.TextField(blank=True)

    def __str__(self):
        return f"PCI Complications for Procedure #{self.procedure_id}"


class PatientOutcome(models.Model):
    patient = models.ForeignKey(Patient, on_delete=models.CASCADE, related_name='outcomes')
    
    developed_new_onset_macce = models.BooleanField(default=False)
    macce_acs = models.BooleanField(default=False)
    macce_new_onset_af = models.BooleanField(default=False)
    macce_cerebrovascular_disease = models.BooleanField(default=False)
    macce_bleed = models.BooleanField(default=False)
    macce_infarct = models.BooleanField(default=False)
    macce_new_onset_heart_failure = models.BooleanField(default=False)

    procedural_mortality = models.BooleanField(default=False)
    date_of_death = models.DateField(blank=True, null=True)
    icod = models.CharField(max_length=255, blank=True)  # Immediate Cause of Death
    acod = models.CharField(max_length=255, blank=True)  # Antecedent Cause of Death
    ucod = models.CharField(max_length=255, blank=True)  # Underlying Cause of Death
    ccod = models.CharField(max_length=255, blank=True)  # Contributory Cause of Death

    def __str__(self):
        return f"Outcome for Patient #{self.patient.patient_code}"