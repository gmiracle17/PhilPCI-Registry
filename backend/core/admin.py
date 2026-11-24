from django.contrib import admin
from .models import Patient, Cardiologist, StemiEpisode, PriorMacce, PciProcedure, Finding, ComorbidityType, PatientComorbidity, SmokingHistory, AlcoholHistory, EcgResult, ntProBNPResults, TroponinResults, CreatinineResults, EgfrResults, LipidProfileResults, Echocardiogram, PciComplication, PatientOutcome

admin.site.register(Patient)
admin.site.register(Cardiologist)
admin.site.register(StemiEpisode)
admin.site.register(PriorMacce)
admin.site.register(PciProcedure)
admin.site.register(Finding)
admin.site.register(ComorbidityType)
admin.site.register(PatientComorbidity)
admin.site.register(SmokingHistory)
admin.site.register(AlcoholHistory)
admin.site.register(EcgResult)
admin.site.register(ntProBNPResults)
admin.site.register(TroponinResults)
admin.site.register(CreatinineResults)
admin.site.register(EgfrResults)
admin.site.register(LipidProfileResults)
admin.site.register(Echocardiogram)
admin.site.register(PciComplication)
admin.site.register(PatientOutcome)





