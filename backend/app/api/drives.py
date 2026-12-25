from datetime import date

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.api.common import topic_by_name
from app.db import get_db
from app.models import (
    Application,
    AuditEvent,
    Company,
    DriveRequirement,
    PlacementDrive,
    SkillRecord,
    StudentProfile,
    Topic,
    TopicMastery,
    User,
)
from app.schemas import DriveCreate, DriveUpdate
from app.security import get_current_user, require_roles

router = APIRouter(prefix="/drives", tags=["drives"])


def serialize_drive(db: Session, drive: PlacementDrive, user: User | None = None) -> dict:
    company = db.get(Company, drive.company_id)
    requirements = db.execute(
        select(DriveRequirement, Topic.name)
        .join(Topic, Topic.id == DriveRequirement.topic_id)
        .where(DriveRequirement.drive_id == drive.id)
    ).all()
    applicants = db.scalar(select(func.count(Application.id)).where(Application.drive_id == drive.id)) or 0
    applied = bool(
        user
        and db.scalar(
            select(Application.id).where(Application.drive_id == drive.id, Application.student_id == user.id)
        )
    )
    return {
        "id": drive.id,
        "companyName": company.name if company else "Unknown company",
        "companyLogo": company.logo_url if company else None,
        "roleTitle": drive.role_title,
        "ctcLpa": drive.ctc_lpa,
        "location": drive.location,
        "driveDate": drive.drive_date.isoformat(),
        "deadline": drive.application_deadline.isoformat(),
        "status": drive.status,
        "eligibleBranches": drive.eligible_branches,
        "minCgpa": drive.min_cgpa,
        "maxBacklogs": drive.max_backlogs,
        "requiredSkills": [
            {"name": topic_name, "minMasteryPercent": requirement.min_mastery_percent}
            for requirement, topic_name in requirements
        ],
        "description": drive.description,
        "selectionProcess": drive.selection_process,
        "totalApplicantsCount": applicants,
        "isApplied": applied,
    }


def get_owned_drive(db: Session, drive_id: str, user: User) -> PlacementDrive:
    drive = db.get(PlacementDrive, drive_id)
    if drive is None:
        raise HTTPException(status_code=404, detail="Placement drive not found.")
    if user.role == "officer" and drive.officer_id != user.id:
        raise HTTPException(status_code=403, detail="You may only manage drives assigned to your account.")
    return drive


@router.get("")
def list_drives(
    search: str | None = None,
    status_filter: str | None = Query(default=None, alias="status"),
    min_ctc: float | None = None,
    limit: int = Query(default=50, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    stmt = select(PlacementDrive).join(Company, Company.id == PlacementDrive.company_id)
    if user.role == "student":
        stmt = stmt.where(PlacementDrive.status == "published")
    elif user.role == "officer":
        stmt = stmt.where(PlacementDrive.officer_id == user.id)
    if status_filter:
        stmt = stmt.where(PlacementDrive.status == status_filter)
    if min_ctc is not None:
        stmt = stmt.where(PlacementDrive.ctc_lpa >= min_ctc)
    if search:
        stmt = stmt.where(
            Company.name.ilike(f"%{search.strip()}%") | PlacementDrive.role_title.ilike(f"%{search.strip()}%")
        )
    drives = db.scalars(stmt.order_by(PlacementDrive.created_at.desc()).limit(limit).offset(offset)).all()
    return [serialize_drive(db, drive, user) for drive in drives]


@router.post("", status_code=status.HTTP_201_CREATED)
def create_drive(
    payload: DriveCreate,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("officer")),
):
    company = db.scalar(select(Company).where(Company.name == payload.company_name.strip()))
    if company is None:
        company = Company(name=payload.company_name.strip(), logo_url=payload.company_logo)
        db.add(company)
        db.flush()
    elif payload.company_logo and not company.logo_url:
        company.logo_url = payload.company_logo
    drive = PlacementDrive(
        company_id=company.id,
        officer_id=user.id,
        role_title=payload.role_title,
        ctc_lpa=payload.ctc_lpa,
        location=payload.location,
        drive_date=payload.drive_date,
        application_deadline=payload.deadline,
        status=payload.status,
        eligible_branches=payload.eligible_branches,
        min_cgpa=payload.min_cgpa,
        max_backlogs=payload.max_backlogs,
        description=payload.description,
        selection_process=payload.selection_process,
    )
    db.add(drive)
    db.flush()
    for requirement in payload.required_skills:
        topic = topic_by_name(db, requirement.name)
        db.add(
            DriveRequirement(
                drive_id=drive.id,
                topic_id=topic.id,
                min_mastery_percent=requirement.min_mastery_percent,
            )
        )
    db.add(AuditEvent(actor_id=user.id, action="drive.created", resource_type="placement_drive", resource_id=drive.id))
    db.commit()
    db.refresh(drive)
    return serialize_drive(db, drive, user)


@router.get("/{drive_id}")
def read_drive(drive_id: str, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    drive = db.get(PlacementDrive, drive_id)
    if drive is None or (user.role == "student" and drive.status != "published"):
        raise HTTPException(status_code=404, detail="Placement drive not found.")
    if user.role == "officer" and drive.officer_id != user.id:
        raise HTTPException(status_code=403, detail="You may only view your assigned drives.")
    return serialize_drive(db, drive, user)


@router.put("/{drive_id}")
def update_drive(
    drive_id: str,
    payload: DriveUpdate,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("officer")),
):
    drive = get_owned_drive(db, drive_id, user)
    values = payload.model_dump(exclude_unset=True, exclude={"required_skills", "deadline"})
    for key, value in values.items():
        setattr(drive, key, value)
    if payload.deadline is not None:
        drive.application_deadline = payload.deadline
    if payload.required_skills is not None:
        db.query(DriveRequirement).filter(DriveRequirement.drive_id == drive.id).delete()
        for requirement in payload.required_skills:
            topic = topic_by_name(db, requirement.name)
            db.add(
                DriveRequirement(
                    drive_id=drive.id,
                    topic_id=topic.id,
                    min_mastery_percent=requirement.min_mastery_percent,
                )
            )
    db.add(AuditEvent(actor_id=user.id, action="drive.updated", resource_type="placement_drive", resource_id=drive.id))
    db.commit()
    db.refresh(drive)
    return serialize_drive(db, drive, user)


def eligibility_for(db: Session, drive: PlacementDrive, student_id: str) -> tuple[bool, list[str], list[dict]]:
    profile = db.scalar(select(StudentProfile).where(StudentProfile.user_id == student_id))
    reasons: list[str] = []
    if profile is None or not profile.branch:
        reasons.append("Complete your student profile to verify eligibility.")
    elif drive.eligible_branches and profile.branch not in drive.eligible_branches:
        reasons.append(f"Branch '{profile.branch}' is not in the eligible branches list.")
    if profile is None or profile.cgpa < drive.min_cgpa:
        reasons.append(f"CGPA is below the minimum requirement of {drive.min_cgpa}.")
    if profile is None or profile.backlogs > drive.max_backlogs:
        reasons.append(f"Active backlogs exceed the maximum allowed ({drive.max_backlogs}).")

    gaps = []
    reqs = db.execute(
        select(DriveRequirement, Topic).join(Topic, Topic.id == DriveRequirement.topic_id)
        .where(DriveRequirement.drive_id == drive.id)
    ).all()
    for requirement, topic in reqs:
        skill = db.scalar(
            select(SkillRecord).join(StudentProfile, StudentProfile.id == SkillRecord.profile_id)
            .where(StudentProfile.user_id == student_id, SkillRecord.topic_id == topic.id)
        )
        mastery = skill.mastery_percent if skill else 0
        gap = max(0, requirement.min_mastery_percent - mastery)
        gaps.append(
            {
                "skillName": topic.name,
                "requiredPercent": requirement.min_mastery_percent,
                "currentPercent": mastery,
                "gapPercent": gap,
                "status": "proficient" if gap == 0 else "critical_gap" if gap > 15 else "needs_improvement",
                "recommendedResources": [],
            }
        )
    return not reasons, reasons, gaps


@router.get("/{drive_id}/eligibility")
@router.get("/{drive_id}/skill-gap", include_in_schema=False)
def drive_eligibility(
    drive_id: str, db: Session = Depends(get_db), user: User = Depends(require_roles("student"))
):
    drive = db.get(PlacementDrive, drive_id)
    if drive is None or drive.status != "published":
        raise HTTPException(status_code=404, detail="Placement drive not found.")
    eligible, reasons, gaps = eligibility_for(db, drive, user.id)
    return {
        "driveId": drive.id,
        "driveTitle": drive.role_title,
        "companyName": db.get(Company, drive.company_id).name,
        "readinessPercentage": round(
            sum(gap["currentPercent"] for gap in gaps) / len(gaps)
        ) if gaps else 0,
        "isEligible": eligible,
        "eligibilityReasons": reasons,
        "skillGaps": gaps,
    }


@router.post("/{drive_id}/applications", status_code=status.HTTP_201_CREATED)
@router.post("/{drive_id}/apply", status_code=status.HTTP_201_CREATED, include_in_schema=False)
def apply_to_drive(
    drive_id: str, db: Session = Depends(get_db), user: User = Depends(require_roles("student"))
):
    drive = db.get(PlacementDrive, drive_id)
    if drive is None or drive.status != "published":
        raise HTTPException(status_code=404, detail="This placement drive is not open.")
    if drive.application_deadline < date.today():
        raise HTTPException(status_code=409, detail="The application deadline has passed.")
    existing = db.scalar(select(Application).where(Application.drive_id == drive.id, Application.student_id == user.id))
    if existing:
        raise HTTPException(status_code=409, detail="You have already applied to this drive.")
    eligible, _, _ = eligibility_for(db, drive, user.id)
    application = Application(drive_id=drive.id, student_id=user.id, eligible=eligible)
    db.add(application)
    db.commit()
    return {"success": True, "drive": serialize_drive(db, drive, user)}


@router.get("/{drive_id}/applications")
def drive_applicants(
    drive_id: str, db: Session = Depends(get_db), user: User = Depends(require_roles("officer", "admin"))
):
    drive = get_owned_drive(db, drive_id, user)
    rows = db.execute(
        select(Application, User, StudentProfile)
        .join(User, User.id == Application.student_id)
        .outerjoin(StudentProfile, StudentProfile.user_id == User.id)
        .where(Application.drive_id == drive.id)
        .order_by(Application.created_at.desc())
    ).all()
    result = []
    for application, student, profile in rows:
        result.append(
            {
                "id": application.id,
                "studentId": student.id,
                "studentName": student.full_name,
                "email": student.email,
                "branch": profile.branch if profile else "",
                "cgpa": profile.cgpa if profile else 0,
                "appliedDate": application.created_at.date().isoformat(),
                "readinessPercent": 0,
                "isEligible": application.eligible,
                "status": application.status,
            }
        )
    return result
