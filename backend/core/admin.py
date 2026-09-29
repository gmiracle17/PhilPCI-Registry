from django.contrib import admin
from .models import Finding, Patient, PciProcedure, Lesion, Intervention

admin.site.register(Patient)
admin.site.register(PciProcedure)
admin.site.register(Lesion)
admin.site.register(Intervention)
admin.site.register(Finding)