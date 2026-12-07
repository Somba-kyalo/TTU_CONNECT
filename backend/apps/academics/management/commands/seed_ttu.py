"""Seed Taita Taveta University and initial Schools, Departments, and Courses."""

from django.core.management.base import BaseCommand
from django.db import transaction

from apps.academics.models import Course, CourseLevel, Department, School
from apps.accounts.models import University


TTU_CATALOG = [
    {
        "code": "SSI",
        "name": "School of Science and Informatics",
        "departments": [
            {
                "code": "DIC",
                "name": "Department of Informatics and Computing",
                "courses": [
                    ("BIT", "BSc. Information Technology", CourseLevel.BACHELORS, 4),
                    ("BCS", "BSc. Computer Science", CourseLevel.BACHELORS, 4),
                    ("DIT", "Diploma in Information Technology", CourseLevel.DIPLOMA, 2),
                ],
            },
            {
                "code": "DMS",
                "name": "Department of Mathematics and Statistics",
                "courses": [
                    ("BMCS", "BSc. Mathematics and Computer Science", CourseLevel.BACHELORS, 4),
                    ("BST", "BSc. Statistics", CourseLevel.BACHELORS, 4),
                ],
            },
        ],
    },
    {
        "code": "SME",
        "name": "School of Mines and Engineering",
        "departments": [
            {
                "code": "DMPE",
                "name": "Department of Mining and Mineral Processing Engineering",
                "courses": [
                    ("BMPE", "BSc. Mining and Mineral Processing Engineering", CourseLevel.BACHELORS, 5),
                ],
            },
            {
                "code": "DCEE",
                "name": "Department of Civil and Environmental Engineering",
                "courses": [
                    ("BCE", "BSc. Civil Engineering", CourseLevel.BACHELORS, 5),
                ],
            },
        ],
    },
    {
        "code": "SBESS",
        "name": "School of Business, Economics and Social Sciences",
        "departments": [
            {
                "code": "DBE",
                "name": "Department of Business and Entrepreneurship",
                "courses": [
                    ("BBIT", "Bachelor of Business Information Technology", CourseLevel.BACHELORS, 4),
                    ("BCOM", "Bachelor of Commerce", CourseLevel.BACHELORS, 4),
                ],
            },
        ],
    },
    {
        "code": "SAEES",
        "name": "School of Agriculture, Earth and Environmental Sciences",
        "departments": [
            {
                "code": "DAS",
                "name": "Department of Agricultural Sciences",
                "courses": [
                    ("BHORT", "BSc. Horticulture", CourseLevel.BACHELORS, 4),
                ],
            },
        ],
    },
]


class Command(BaseCommand):
    help = "Idempotently seed Taita Taveta University (TTU) and baseline academic catalog."

    @transaction.atomic
    def handle(self, *args, **options):
        university, _ = University.objects.update_or_create(
            short_code="TTU",
            defaults={
                "name": "Taita Taveta University",
                "slug": "ttu",
                "student_email_domains": ["students.ttu.ac.ke"],
                "lecturer_email_domains": ["ttu.ac.ke"],
                "is_active": True,
            },
        )

        schools_count = 0
        depts_count = 0
        courses_count = 0

        for school_data in TTU_CATALOG:
            school, created = School.objects.update_or_create(
                university=university,
                code=school_data["code"],
                defaults={"name": school_data["name"], "is_active": True},
            )
            schools_count += int(created)
            for dept_data in school_data["departments"]:
                dept, created = Department.objects.update_or_create(
                    school=school,
                    code=dept_data["code"],
                    defaults={"name": dept_data["name"], "is_active": True},
                )
                depts_count += int(created)
                for code, name, level, duration in dept_data["courses"]:
                    _, created = Course.objects.update_or_create(
                        department=dept,
                        code=code,
                        defaults={"name": name, "level": level, "duration_years": duration, "is_active": True},
                    )
                    courses_count += int(created)

        self.stdout.write(
            self.style.SUCCESS(
                f"Seeded TTU catalog (new schools={schools_count}, depts={depts_count}, courses={courses_count})."
            )
        )
