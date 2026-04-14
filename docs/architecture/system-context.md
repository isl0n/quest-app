# System Context — quest-app

**Last updated:** 2026-02-23

## Primary Actors
USER — passes quests, views own results  
ADMIN — manages users and content

## Components
Web (Angular SPA) → Untrusted  
API (NestJS GraphQL) → Security Boundary  
Database (Postgres) → Trusted Storage

## Trust Boundaries
Browser ↔ API → Auth/RBAC enforced on API  
API ↔ DB → Data integrity
