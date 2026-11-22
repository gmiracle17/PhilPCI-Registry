from django.contrib import admin
from .models import Patient, Cardiologist, StemiEpisode, PriorMacce, PciProcedure, Lesion, Intervention, Finding, ComorbidityType, PatientComorbidity, SmokingHistory, AlcoholHistory, EcgResult, LabResult, TroponinSerial, Echocardiogram, PciComplication, PatientOutcome

admin.site.register(Patient)
admin.site.register(Cardiologist)
admin.site.register(StemiEpisode)
admin.site.register(PriorMacce)
admin.site.register(PciProcedure)
admin.site.register(Lesion)
admin.site.register(Intervention)
admin.site.register(Finding)
admin.site.register(ComorbidityType)
admin.site.register(PatientComorbidity)
admin.site.register(SmokingHistory)
admin.site.register(AlcoholHistory)
admin.site.register(EcgResult)
admin.site.register(LabResult)
admin.site.register(TroponinSerial)
admin.site.register(Echocardiogram)
admin.site.register(PciComplication)
admin.site.register(PatientOutcome)





