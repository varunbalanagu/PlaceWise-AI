from datetime import date
from typing import Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field, HttpUrl, field_validator, model_validator


def to_camel(value: str) -> str:
    first, *rest = value.split("_")
    return first + "".join(part.capitalize() for part in rest)


class APIModel(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True, from_attributes=True)


Role = Literal["student", "officer", "admin"]


class RegisterRequest(APIModel):
    email: EmailStr
    name: str = Field(min_length=2, max_length=160)
    password: str = Field(min_length=10, max_length=128)
    role: Role = "student"
    branch: str | None = Field(default=None, max_length=120)
    graduation_year: int | None = Field(default=None, ge=2000, le=2100)


class LoginRequest(APIModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=128)
    role: Role | None = None


class RefreshRequest(APIModel):
    refresh_token: str = Field(min_length=32, max_length=512)


class ProfileUpdate(APIModel):
    cgpa: float | None = Field(default=None, ge=0, le=10)
    branch: str | None = Field(default=None, min_length=1, max_length=120)
    graduation_year: int | None = Field(default=None, ge=2000, le=2100)
    backlogs: int | None = Field(default=None, ge=0, le=100)
    target_companies: list[str] | None = None
    resume_url: str | None = Field(default=None, max_length=2048)


class SkillGapAnalyzeRequest(APIModel):
    job_description: str = Field(min_length=30, max_length=30000)
    required_mastery_percent: int = Field(default=70, ge=0, le=100)


class SkillMasteryInput(APIModel):
    name: str = Field(min_length=1, max_length=160)
    mastery_percent: int = Field(ge=0, le=100)


class MlPlaygroundAnalyzeRequest(SkillGapAnalyzeRequest):
    student_skills: list[SkillMasteryInput] = Field(default_factory=list, max_length=50)


class MlTrainingRequest(APIModel):
    csv_content: str = Field(min_length=20, max_length=2_000_000)


class SkillCreate(APIModel):
    name: str = Field(min_length=1, max_length=160)
    category: str = Field(min_length=1, max_length=80)
    mastery_percent: int = Field(ge=0, le=100)
    verified: bool = False


class RequiredSkill(APIModel):
    name: str = Field(min_length=1, max_length=160)
    min_mastery_percent: int = Field(ge=0, le=100)


class DriveCreate(APIModel):
    company_name: str = Field(min_length=1, max_length=160)
    company_logo: str | None = None
    role_title: str = Field(min_length=1, max_length=160)
    ctc_lpa: float = Field(gt=0, le=1000)
    location: str = Field(min_length=1, max_length=200)
    drive_date: date
    deadline: date
    status: Literal["draft", "published", "closed"] = "draft"
    eligible_branches: list[str] = Field(default_factory=list)
    min_cgpa: float = Field(ge=0, le=10)
    max_backlogs: int = Field(ge=0, le=100)
    required_skills: list[RequiredSkill] = Field(default_factory=list)
    description: str = ""
    selection_process: list[str] = Field(default_factory=list)

    @model_validator(mode="after")
    def deadline_not_after_drive(self) -> "DriveCreate":
        if self.deadline > self.drive_date:
            raise ValueError("Application deadline cannot be after the drive date.")
        return self


class DriveUpdate(APIModel):
    role_title: str | None = Field(default=None, min_length=1, max_length=160)
    ctc_lpa: float | None = Field(default=None, gt=0, le=1000)
    location: str | None = Field(default=None, min_length=1, max_length=200)
    drive_date: date | None = None
    deadline: date | None = None
    status: Literal["draft", "published", "closed"] | None = None
    eligible_branches: list[str] | None = None
    min_cgpa: float | None = Field(default=None, ge=0, le=10)
    max_backlogs: int | None = Field(default=None, ge=0, le=100)
    required_skills: list[RequiredSkill] | None = None
    description: str | None = None
    selection_process: list[str] | None = None


class AnswerSubmission(APIModel):
    question_id: str
    selected_option_id: str = ""
    time_spent_seconds: int = Field(default=0, ge=0, le=86400)
    flagged: bool = False


class AssessmentSubmit(APIModel):
    answers: list[AnswerSubmission]


class TaskCreate(APIModel):
    title: str = Field(min_length=1, max_length=240)
    category: str = Field(min_length=1, max_length=80)
    estimated_minutes: int = Field(default=30, ge=1, le=1440)
    due_date: date | None = None
    priority: Literal["High", "Medium", "Low"] = "Medium"


class TaskUpdate(APIModel):
    completed: bool


class InterviewCreate(APIModel):
    type: Literal["Technical", "HR", "System Design", "Behavioral"]
    target_role: str = Field(min_length=1, max_length=160)
    difficulty: Literal["Junior", "Mid-Level", "Senior"]
    duration_minutes: int = Field(ge=5, le=180)


class InterviewResponseCreate(APIModel):
    user_text: str = Field(min_length=1, max_length=10000)


class QuestionCreate(APIModel):
    topic: str = Field(min_length=1, max_length=160)
    category: str = Field(min_length=1, max_length=100)
    difficulty: Literal["Easy", "Medium", "Hard"]
    stem: str = Field(min_length=5)
    options: list[dict[str, str]] = Field(min_length=2)
    correct_option_id: str = Field(min_length=1, max_length=40)
    explanation: str = ""
    code_snippet: str | None = None

    @field_validator("options")
    @classmethod
    def correct_answer_must_exist(cls, options: list[dict[str, str]], info):
        return options

    @model_validator(mode="after")
    def validate_option_ids(self) -> "QuestionCreate":
        option_ids = {option.get("id") for option in self.options}
        if self.correct_option_id not in option_ids:
            raise ValueError("Correct option must match one of the submitted option IDs.")
        if any(not option.get("text") for option in self.options):
            raise ValueError("Each option must include an id and text.")
        return self


class ResourceCreate(APIModel):
    title: str = Field(min_length=1, max_length=240)
    category: str = Field(min_length=1, max_length=100)
    type: Literal["Article", "Video", "CheatSheet", "PracticeSet"]
    url: HttpUrl
    author: str = ""
    read_time_minutes: int = Field(default=0, ge=0, le=10000)
    tags: list[str] = Field(default_factory=list)
