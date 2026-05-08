# YouGet (formerly OpenClaw Opportunity Platform)

## 🏆 OpenClaw Hackathon Submission

**YouGet** is a high-fidelity, microservice-based autonomous workspace orchestrator. It acts as a personal Chief of Staff, dynamically scraping leads (LinkedIn, GitHub, X), synthesizing context, and orchestrating personalized outreach pipelines using intelligent subagents.

---

## 📊 Evaluation Criteria Mapping

### 1. Working Prototype / Functionality (35%)
- **Microservice Architecture:** Fully decoupled `pnpm` monorepo featuring a Next.js frontend, Fastify API gateway, and specialized backend workers (`message-gen`, `strategy-engine`).
- **Asynchronous Orchestration:** Uses `BullMQ` and `Redis` to manage background agent tasks (`plan.created` -> `draft.ready`).
- **Interactive UI:** A highly polished, reactive dashboard that tracks real-time subagent execution and platform lead states.

### 2. Technical Depth of Contribution (25%)
- **Custom Agent Framework:** Implements a deterministic strategy engine rather than relying on generic LLM wrappers.
- **Strict Output Control:** The `message-gen` service strictly enforces non-AI tone via comprehensive few-shot prompting (`COLD OUTREACH MEGA-GUIDE.md`).
- **Robust Infrastructure:** Prisma ORM for database management, Docker-ready deployments, and event-driven worker queues.

### 3. User Experience (UI/UX, Usability, Novelty) (15%)
- **Premium Interface:** Inspired by high-end productivity tools (e.g., Notion). Features dark/light mode, custom glassmorphic tooltips, and a zero-clutter aesthetic.
- **Predictable Onboarding:** Replaces traditional complex forms with a natural, intent-based conversational intake.
- **First-Person POV Automation:** Designed to feel like an authentic extension of the user, requiring minimal clicks to execute complex multi-platform outreach.

### 4. Relevance to Theme & Business Importance (15%)
- **High-Value Problem:** Cold outreach is historically tedious and spammy. YouGet solves this by automating hyper-personalized, context-aware networking for high-stakes roles (e.g., Founders, Staff Engineers).

### 5. Presentation & Documentation (10%)
- Includes detailed `Skill.md` logic, Memory implementation architectures, and a comprehensive video demonstration.

---

## 💻 Setup, Build, and Run Instructions (Windows)

### Prerequisites
- Node.js (v18+)
- `pnpm` (`npm install -g pnpm`)
- Docker Desktop (for Redis/Postgres)

### 1. Infrastructure Setup
Open a PowerShell terminal in the repository root and start the backing services:
```powershell
docker-compose up -d
```

### 2. Install Dependencies
```powershell
pnpm install
```

### 3. Database Migration
```powershell
# Navigate to db package or run workspace command
pnpm --filter @repo/db prisma migrate dev
```

### 4. Run the Platform
Run all microservices and the frontend concurrently:
```powershell
pnpm run dev
```

### 5. View the Demo
To view the interactive, guided UI/UX simulation (the primary video deliverable):
- Navigate to `docs/demo/demo_interactive_flow.html` and open it in any modern browser (Chrome/Edge).

---

## 🧠 Memory & Skill Implementations
- **Skill Implementation:** See `Skill.md` for the formal definition of the YouGet Outreach Agent.
- **Memory Implementation:** See `Memory.md` for the architectural breakdown of how OpenClaw retains context.
