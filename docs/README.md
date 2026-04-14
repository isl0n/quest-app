# quest-app Documentation

This folder contains **product, architecture, and development documentation** for quest-app.

The documentation is intentionally split by concerns:

- **Product** → what the system should do
- **Architecture** → how the system is designed
- **Development** → how the system is implemented and evolved

---

# 📘 1. Product Documentation

Describes system behavior from a **user/business/UX perspective**.

### `product/user-flows.md`
End-to-end user journeys:

- USER flows (login → browse → pass → results)
- ADMIN flows (manage users, manage quests)

Primary use:
- feature definition
- acceptance criteria
- UX alignment

---

### `product/frontend-screens.md`
Concrete frontend scope and acceptance criteria:

- route map + screen list (MVP)
- required GraphQL operations (documents for codegen)
- per-screen loading/error/empty states
- minimal acceptance criteria for FE delivery

Primary use:
- FE implementation “task list”
- QA checklists
- keeping FE aligned with API contract

---

### `product/roles-capabilities.md`
Role-based capability matrix:

- USER vs ADMIN permissions (product view)
- UI visibility rules
- Navigation implications

Primary use:
- UX decisions
- Guard logic
- ACL sanity checks

---

# 📗 2. Architecture Documentation

Describes system structure, contracts, and invariants.

### `architecture/SAD.md`
Top-level Software Architecture Document:

- stakeholders & concerns
- system views
- architectural drivers

Primary use:
- architecture overview
- onboarding
- decision context

---

### `architecture/domain-model.md`
Core domain concepts:

- entities
- relationships
- invariants
- ubiquitous language

Primary use:
- backend design
- API modeling
- avoiding semantic drift

---

### `architecture/api-contract.md`
System contract definition:

- GraphQL operations
- compatibility rules
- contract stability policy

Primary use:
- FE/BE integration
- codegen stability
- refactoring safety

---

### `architecture/acl-model.md`
Access control & security policies:

- roles & permissions
- ownership scoping rules
- enforcement boundaries

Primary use:
- guards/resolvers/services
- UI visibility alignment

---

### `architecture/error-model.md`
Unified error handling strategy:

- canonical error categories
- frontend reaction rules
- UX consistency

Primary use:
- Apollo error handling
- UX behavior
- API stability

---

### `architecture/frontend-architecture.md`
Frontend structural decisions:

- feature boundaries
- routing model
- Apollo/codegen placement
- state ownership

Primary use:
- FE scalability
- preventing coupling
- parallel feature work

---

### `architecture/adr/`
Architecture Decision Records:

Short documents explaining **why decisions were made**.

Examples:
- GraphQL as contract
- RBAC enforcement strategy
- Codegen policy
- JWT storage model

Primary use:
- historical context
- architectural discipline

---

# 📙 3. Development Documentation

Describes implementation workflow and execution strategy.

### `development/workflow.md`
Engineering workflow:

- local dev commands
- codegen habits
- branching strategy
- testing policy

---

### `development/codegen-workflow.md`
Autogeneration rules:

- prisma codegen
- schema snapshot strategy
- GraphQL codegen placement and targets

---

### `development/development-plan.md`
Execution roadmap:

- workstreams
- milestones
- implementation sequencing

---

### `development/stack-versions.md`
Version matrix for the repo stack (current + planned).

---

# 🧭 Source of Truth (critical references)

| Concern | Source |
|----------|---------|
| Domain semantics | `architecture/domain-model.md` |
| API behavior | `architecture/api-contract.md` |
| Access control | `architecture/acl-model.md` |
| Error behavior | `architecture/error-model.md` |
| System behavior | `product/user-flows.md` |
| FE acceptance | `product/frontend-screens.md` |

---

# 🧩 How to use this documentation

**Adding a new feature:**

1. Update `product/user-flows.md` (if behavior changes)
2. Update `product/frontend-screens.md` (if UI scope/acceptance changes)
3. Update `roles-capabilities.md` (if permissions change)
4. Update `api-contract.md` (if API changes)
5. Add ADR if decision is architectural
6. Implement code

---

**Investigating a bug / inconsistency:**

Check in order:

1. Product expectations → user flows + frontend screens
2. Contract rules → API contract
3. ACL rules → ACL model
4. Error behavior → Error model

---

# 📌 Notes

- Documentation is **living**, not static.
- Contracts and models must evolve together with code.
- ADRs capture decisions, not discussions.
