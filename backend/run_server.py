import os, sys, traceback
from pathlib import Path

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings")

data_dir = Path(os.environ.get("APP_DATA_DIR", "."))
data_dir.mkdir(parents=True, exist_ok=True)

try:
    print("Starting backend...", flush=True)
    import django
    django.setup()
    print("Django ready", flush=True)

    from django.core.management import call_command
    call_command("migrate", interactive=False)
    print("Migrations done", flush=True)

    from django.core.wsgi import get_wsgi_application
    from waitress import serve
    port = int(os.environ.get("BACKEND_PORT", "8765"))
    print(f"Serving on http://127.0.0.1:{port}", flush=True)
    serve(get_wsgi_application(), host="127.0.0.1", port=port)
except Exception:
    (data_dir / "backend-error.log").write_text(traceback.format_exc())
    traceback.print_exc()
    sys.exit(1)