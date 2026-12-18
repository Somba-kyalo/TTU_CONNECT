import shutil
import subprocess
from datetime import datetime
from pathlib import Path

from django.conf import settings
from django.core.management.base import BaseCommand, CommandError


class Command(BaseCommand):
    help = "Create a timestamped backup of the configured database."

    def add_arguments(self, parser):
        parser.add_argument(
            "--output-dir",
            default=str(settings.BASE_DIR.parent / "backups"),
            help="Directory where the backup will be stored.",
        )

    def handle(self, *args, **options):
        output_dir = Path(options["output_dir"]).resolve()
        output_dir.mkdir(parents=True, exist_ok=True)
        timestamp = datetime.now().strftime("%Y%m%d-%H%M%S")
        vendor = settings.DATABASES["default"]["ENGINE"]

        if "sqlite3" in vendor:
            source = Path(settings.DATABASES["default"]["NAME"])
            destination = output_dir / f"ttu-connect-{timestamp}.sqlite3"
            if not source.exists():
                raise CommandError(f"SQLite database not found: {source}")
            shutil.copy2(source, destination)
        elif "postgresql" in vendor:
            database_url = getattr(settings, "DATABASE_URL", "")
            if not database_url:
                raise CommandError("DATABASE_URL is required for PostgreSQL backups.")
            destination = output_dir / f"ttu-connect-{timestamp}.dump"
            try:
                with destination.open("wb") as backup:
                    subprocess.run(
                        ["pg_dump", "--format=custom", database_url],
                        stdout=backup,
                        check=True,
                    )
            except FileNotFoundError as exc:
                destination.unlink(missing_ok=True)
                raise CommandError("pg_dump is not installed or not available in PATH.") from exc
            except subprocess.CalledProcessError as exc:
                destination.unlink(missing_ok=True)
                raise CommandError(f"pg_dump failed with exit code {exc.returncode}") from exc
        else:
            raise CommandError(f"Unsupported database backend: {vendor}")

        self.stdout.write(self.style.SUCCESS(f"Database backup created: {destination}"))
