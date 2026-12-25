# PlaceWise AI Frontend

PlaceWise AI is an AI-driven placement preparation platform that helps students analyze drive-specific skill gaps, complete diagnostic assessments, practice AI text-based mock interviews, track personalized study plans, and view actionable placement analytics. Placement Officers and Administrators can configure placement drives, track applicant readiness, manage question banks, and review ML service health.

---

## 🚀 Quick Start Guide

### Prerequisites
- Node.js (v18.x or later recommended)
- npm or yarn

### Installation
```bash
# Navigate to the frontend directory
cd frontend

# Install dependencies
npm install
```

### Running Development Server
```bash
# Start Vite development server
npm run dev
```

### Building for Production
```bash
# Typecheck & Build
npm run build
```

### Running Automated Tests
```bash
# Run Vitest test suites
npm run test
```

---

## 🛠️ Features & Roles

### 1. Student Portal 🎓
- **Readiness Dashboard**: Visual readiness metrics, radar scores, daily tasks checklist.
- **Placement Drive Hub**: Drive listing with filters (Salary, Role, Branch), drive detail, and drive-specific skill-gap radar comparison.
- **Diagnostic Assessment & Results**: Interactive timed testing interface, answer palette, auto-save, and topic-wise result breakdown.
- **AI Text Mock Interviews**: Setup custom role interviews, real-time response evaluation, detailed score feedback across communication, technical, and problem-solving dimensions.
- **Personalized Study Plan**: Categorized daily study tasks with instant completion persistence.
- **Practice Question Bank**: Topic & difficulty filtered practice problems with instant answer verification.

### 2. Placement Officer Portal 📊
- **Officer Dashboard**: Overview of drive applicants, readiness stats, active drive status.
- **Placement Drive CRUD**: Configure company roles, CGPA eligibility, required topics, minimum mastery thresholds, and selection dates.
- **Applicant & Preparation Analytics**: View applicant rosters, identify skill-gap flags, and export applicant data.

### 3. Administrator Portal ⚙️
- **Admin Dashboard**: System usage metrics, active test sessions, AI model throughput.
- **User Management**: Manage Student, Placement Officer, and Administrator permissions.
- **Question & Resource Library**: Manage assessment question banks and learning resources.
- **ML Status & Evaluation**: Monitor AI latency, score calibration, prompt templates, and service fallback.
- **Audit Logs**: System security events log with search and severity filtering.

### ML demo testing
The ML playground is available at **Admin → ML Status & Metrics**. To test real training and inference, run the backend, sign in with a seeded admin account, and set `VITE_USE_MOCK_API=false` and `VITE_API_BASE_URL=http://localhost:8000/api/v1` in the frontend environment. Load the synthetic sample CSV, submit it for training, wait for the status to become **READY**, then use **Test trained model** with the sample job description or your own input. The output shows its dataset source and clearly warns when it came from synthetic examples. Mock mode does not generate pretend ML results.

---

## 🧪 Demo Mode & Quick Role Switching
By default, `VITE_USE_MOCK_API=true` is enabled. You can use the top **Role Switcher** bar in demo mode to instantly test all three roles without logging out!
