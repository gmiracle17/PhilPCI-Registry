from io import BytesIO

from django.contrib.auth import get_user_model
from django.db import connection
from django.db.migrations.executor import MigrationExecutor
from django.test import TestCase, TransactionTestCase, override_settings
from openpyxl import load_workbook
from rest_framework.test import APIClient

from .models import Finding, Patient, PciProcedure


def finding_payload(patient_id=None, **changes):
    data = {
        "id": "finding-one", "patientId": patient_id, "segmentId": 3,
        "lesionType": "B1", "lesionLengthMm": 18, "stenosisPercent": 80,
        "calcification": "moderate", "notes": "Test finding",
        "intervention": {
            "performed": True, "deviceType": "semi-compliant-balloon",
            "deviceDiameterMm": 3, "deviceLengthMm": 20,
            "ivus": True, "oct": False, "rotationalAtherectomy": False,
            "orbitalAtherectomy": False, "intravascularLithotripsy": False,
        },
    }
    data.update(changes)
    return data


class RegistryApiTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.client.force_authenticate(get_user_model().objects.create_user("tester"))
        self.patient = Patient.objects.create(patient_code="TEST-001", initials="AB")

    def test_intake_round_trip_and_omitted_sections(self):
        payload = {
            "age": 50,
            "episode": {"pci_date": "2026-11-20T10:00:00Z", "killip_class": "I"},
            "smoking": {"smoking": "Never Smoked"},
            "alcohol": {"alcohol_intake": "Never Drank"},
            "prior_macce": {"prior_mi": True},
            "ecg": {"rhythm": "Sinus"},
            "lab_result": {
                "result_datetime": "2026-11-20T09:00:00Z", "creatinine_mg_dl": "1.20",
                "troponins": [{"timestamp": "2026-11-20T09:00:00Z", "absolute_value": "2.500"}],
            },
            "echo_initial": {"ef_percent": "55.00"},
            "echo_follow_up": {"ef_percent": "60.00"},
            "procedure": {"ira_revascularized": True, "complication": {"developed_complications": True}},
            "outcome": {"developed_new_onset_macce": False},
            "comorbidities": [{"name": "Hypertension", "details": ""}],
        }
        response = self.client.patch(f"/api/patients/{self.patient.pk}/", payload, format="json")
        self.assertEqual(response.status_code, 200, response.data)
        self.assertEqual(len(response.data["episodes"]), 1)
        self.assertEqual(len(response.data["lab_results"][0]["troponins"]), 1)
        self.assertTrue(response.data["procedures"][0]["complication"]["developed_complications"])
        self.assertIsNotNone(response.data["procedures"][0]["performed_at"])
        self.assertEqual(response.data["procedures"][0]["stemi_episode"], self.patient.episodes.get().pk)
        self.client.patch(f"/api/patients/{self.patient.pk}/", {"age": 51}, format="json")
        self.assertEqual(self.patient.lab_results.count(), 1)
        self.assertEqual(self.patient.procedures.count(), 1)
        self.assertEqual(self.client.get("/api/patients/").status_code, 200)

    def test_finding_create_patch_filter_delete(self):
        response = self.client.put("/api/findings/finding-one/", finding_payload(self.patient.pk), format="json")
        self.assertEqual(response.status_code, 201, response.data)
        self.assertEqual(response.data["segmentId"], 3)
        self.assertEqual(response.data["intervention"]["deviceType"], "semi-compliant-balloon")
        response = self.client.patch("/api/findings/finding-one/", {"notes": "Updated"}, format="json")
        self.assertEqual(response.status_code, 200, response.data)
        self.assertEqual(response.data["notes"], "Updated")
        self.assertEqual(self.client.get(f"/api/findings/?patient={self.patient.pk}").data[0]["id"], "finding-one")
        self.assertEqual(self.client.get("/api/findings/?patient=99999").data, [])
        self.assertEqual(self.client.delete("/api/findings/finding-one/").status_code, 204)
        self.assertFalse(Finding.objects.exists())

    def test_all_supported_and_legacy_devices(self):
        for device, _ in Finding.DeviceType.choices:
            payload = finding_payload(self.patient.pk)
            payload["intervention"]["deviceType"] = device
            response = self.client.put("/api/findings/finding-one/", payload, format="json")
            self.assertIn(response.status_code, (200, 201), response.data)

    def test_finding_rejects_bad_segment_and_stenosis(self):
        for field, value in (("segmentId", 12), ("stenosisPercent", 101), ("lesionLengthMm", -1)):
            response = self.client.put("/api/findings/finding-one/", finding_payload(self.patient.pk, **{field: value}), format="json")
            self.assertEqual(response.status_code, 400, response.data)
        self.assertFalse(Finding.objects.exists())

    def test_finding_rejects_device_details_without_intervention(self):
        data = finding_payload(self.patient.pk)
        data["intervention"]["performed"] = False
        response = self.client.put("/api/findings/finding-one/", data, format="json")
        self.assertEqual(response.status_code, 400)

    def test_procedure_endpoint_and_rejected_old_writes(self):
        response = self.client.post("/api/procedures/", {"patient": self.patient.pk}, format="json")
        self.assertEqual(response.status_code, 201, response.data)
        self.assertNotIn("lesions", response.data)
        self.assertNotIn("used_ivus", response.data)
        self.assertEqual(self.client.get("/api/procedures/").status_code, 200)
        for data in ({"lesions": []}, {"used_ivus": True}):
            response = self.client.post("/api/procedures/", {"patient": self.patient.pk, **data}, format="json")
            self.assertEqual(response.status_code, 400)
            response = self.client.patch(f"/api/patients/{self.patient.pk}/", {"procedure": data}, format="json")
            self.assertEqual(response.status_code, 400)

    def test_procedure_update_preserves_existing_episode_link(self):
        original = self.patient.episodes.create(pci_date="2026-11-19T10:00:00Z")
        self.patient.episodes.create(pci_date="2026-11-20T10:00:00Z")
        procedure = PciProcedure.objects.create(patient=self.patient, stemi_episode=original)
        response = self.client.patch(f"/api/patients/{self.patient.pk}/", {"procedure": {"ira_revascularized": True}}, format="json")
        self.assertEqual(response.status_code, 200, response.data)
        procedure.refresh_from_db()
        self.assertEqual(procedure.stemi_episode_id, original.pk)

    def test_export_contains_procedures_and_findings(self):
        self.client.put("/api/findings/finding-one/", finding_payload(self.patient.pk), format="json")
        PciProcedure.objects.create(patient=self.patient)
        response = self.client.get("/api/patients/export/excel/")
        self.assertEqual(response.status_code, 200)
        workbook = load_workbook(BytesIO(response.content))
        self.assertIn("Procedures", workbook.sheetnames)
        self.assertEqual(workbook["Findings"].max_row, 2)
        self.assertNotIn("Used ivus", [cell.value for cell in workbook["Procedures"][1]])
        response = self.client.get("/api/findings/export/excel/")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(load_workbook(BytesIO(response.content)).active.max_row, 2)


class RefactorMigrationTests(TransactionTestCase):
    old = ("core", "0002_finding_patient")
    new = ("core", "0003_remove_lesion_procedure_and_more")

    def setUp(self):
        executor = MigrationExecutor(connection)
        executor.migrate([self.old])
        self.apps = executor.loader.project_state([self.old]).apps
        self.patient = self.apps.get_model("core", "Patient").objects.create(patient_code="LEGACY-001")

    def tearDown(self):
        # Clean legacy fixtures before restoring the schema for the next test.
        self.apps.get_model("core", "Intervention").objects.all().delete()
        self.apps.get_model("core", "Lesion").objects.all().delete()
        self.apps.get_model("core", "PciProcedure").objects.all().update(used_ivus=False, used_oct=False, used_rotational_atherectomy=False)
        MigrationExecutor(connection).migrate([self.new])
        super().tearDown()

    def test_upgrade_preserves_findings_procedures_and_labs(self):
        Procedure = self.apps.get_model("core", "PciProcedure")
        procedure = Procedure.objects.create(patient_id=self.patient.pk, performed_at="2026-11-20T10:00:00Z", interventional_cardiologist="Dr Test")
        self.apps.get_model("core", "Finding").objects.create(id="existing", patient_id=self.patient.pk, segment_id=3, lesion_type="B1", lesion_length_mm=18, stenosis_percent=80, calcification="moderate", device_type="balloon")
        self.apps.get_model("core", "LabResult").objects.create(patient_id=self.patient.pk, result_datetime="2026-11-20T10:00:00Z")
        MigrationExecutor(connection).migrate([self.new])
        self.assertEqual(Finding.objects.get(pk="existing").device_type, "balloon")
        self.assertEqual(PciProcedure.objects.get(pk=procedure.pk).interventional_cardiologist, "Dr Test")
        self.assertEqual(Patient.objects.get(pk=self.patient.pk).lab_results.count(), 1)
        self.assertNotIn("core_lesion", connection.introspection.table_names())
        self.assertNotIn("core_intervention", connection.introspection.table_names())
        # Restore the old state so tearDown can use historical models.
        MigrationExecutor(connection).migrate([self.old])

    def test_upgrade_blocks_nonempty_legacy_tables(self):
        proc = self.apps.get_model("core", "PciProcedure").objects.create(patient_id=self.patient.pk, performed_at="2026-11-20T10:00:00Z")
        self.apps.get_model("core", "Lesion").objects.create(procedure_id=proc.pk, segment="LAD", lesion_type="B", length_mm=10)
        with self.assertRaisesMessage(RuntimeError, "legacy rows exist"):
            MigrationExecutor(connection).migrate([self.new])
        self.assertEqual(self.apps.get_model("core", "Lesion").objects.count(), 1)

    def test_upgrade_blocks_procedure_flags(self):
        proc = self.apps.get_model("core", "PciProcedure").objects.create(patient_id=self.patient.pk, performed_at="2026-11-20T10:00:00Z")
        for field in ("used_ivus", "used_oct", "used_rotational_atherectomy"):
            type(proc).objects.filter(pk=proc.pk).update(**{field: True})
            with self.assertRaisesMessage(RuntimeError, field):
                MigrationExecutor(connection).migrate([self.new])
            type(proc).objects.filter(pk=proc.pk).update(**{field: False})


class AuthApiTests(TestCase):
    def setUp(self):
        self.client = APIClient()

    def test_patient_data_needs_sign_in(self):
        for url in ("/api/patients/", "/api/findings/", "/api/procedures/", "/api/patients/export/excel/"):
            self.assertEqual(self.client.get(url).status_code, 401, url)

    def test_setup_login_logout(self):
        account = {"username": "admin", "password": "a-long-test-passphrase"}
        self.assertTrue(self.client.get("/api/auth/status/").data["needs_setup"])
        self.assertEqual(self.client.post("/api/auth/setup/", account).status_code, 201)
        self.assertEqual(self.client.post("/api/auth/setup/", account).status_code, 403)
        wrong = {**account, "password": "nope"}
        self.assertEqual(self.client.post("/api/auth/login/", wrong).status_code, 400)
        token = self.client.post("/api/auth/login/", account).data["token"]
        self.client.credentials(HTTP_AUTHORIZATION=f"Token {token}")
        self.assertEqual(self.client.get("/api/patients/").status_code, 200)
        self.assertEqual(self.client.post("/api/auth/logout/").status_code, 204)
        self.assertEqual(self.client.get("/api/patients/").status_code, 401)

    def test_only_admins_manage_accounts(self):
        User = get_user_model()
        new = {"username": "nurse", "password": "a-long-test-passphrase"}
        self.client.force_authenticate(User.objects.create_user("regular"))
        self.assertEqual(self.client.post("/api/auth/users/", new, format="json").status_code, 403)
        self.client.force_authenticate(User.objects.create_superuser("boss"))
        created = self.client.post("/api/auth/users/", new, format="json")
        self.assertEqual(created.status_code, 201, created.data)
        self.assertFalse(created.data["is_admin"])
        url = f"/api/auth/users/{created.data['id']}/password/"
        self.assertEqual(self.client.post(url, {"password": "another-long-passphrase"}).status_code, 204)
        self.assertTrue(User.objects.get(username="nurse").check_password("another-long-passphrase"))


@override_settings(DEFAULT_ACCOUNTS_ENABLED=True)
class DefaultAccountTests(TestCase):
    def test_built_in_accounts_are_always_available(self):
        client = APIClient()
        self.assertFalse(client.get("/api/auth/status/").data["needs_setup"])
        admin = {"username": "Admin", "password": "Admin@1234"}
        user = {"username": "User", "password": "User@1234"}
        self.assertTrue(client.post("/api/auth/login/", admin).data["is_admin"])
        self.assertFalse(client.post("/api/auth/login/", user).data["is_admin"])
        get_user_model().objects.filter(username="User").delete()
        self.assertEqual(client.post("/api/auth/login/", user).status_code, 200)
