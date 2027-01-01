# ODD: Restructurar PR #93 y #94 en chained PRs de ~400 líneas

## Specs

S1: Cerrar PR #93 (Phase 0 Infrastructure Foundation) sin mergear — 35.456 additions, 125 archivos, supera el límite de ~400 líneas por PR.
S2: Cerrar PR #94 (Phase 1 Fleet Domain Implementation) sin mergear — 35.456 additions, 125 archivos, supera el límite de ~400 líneas por PR.
S3: Reabrir el trabajo como chained PRs, cada uno de ~400 líneas máximo.
S4: Cada chained PR incluye tests y documentación.
S5: Preservar SHAs de commit (no squash-merge).
S6: Cada chained PR pasa GREEN (typecheck + suite + repo checks) antes de pedir review.
S7: Asignar cada chained PR a Bladimir (@ipproyectosysoluciones).

## Tasks

T1: Analizar commit 9844219 y agrupar archivos por dominio/layer — S1,S2,S3 — DONE
T2: Chained PR 1: shared kernel + go.mod/go.sum — PR #95, 37 líneas, Phase 0 — DONE
T3: Chained PR 2: Docker Compose infrastructure — Sin cambios nuevos en 9844219. Saltado.
T4: Chained PR 3: design system tokens (BRAND_DESIGN.md) — PR #96, 4 líneas, Phase 0 — DONE
T5: Chained PR 4: Angular 18 scaffold — Ya existe en dev (ec06022). Saltado.
T6: Chained PR 5: documentación PAPER.md — PR #97, 2 líneas, Phase 0 — DONE
T7: Chained PR 6: documentación PRD.md — PR #98, 220 líneas, Phase 0 — DONE
T8: Chained PR 7: documentación ROADMAP.md — PR #99, 364 líneas, Phase 0 — DONE
T9: Chained PR 8: documentación SECURITY.md + COMPLIANCE.md — PR #100, 6 líneas, Phase 0 — DONE
T10: Chained PR 9-16: Fleet domain (entities, app, interfaces, migrations, SQL x3, repos x4) — PRs #101-#116, Phase 1 — DONE
T11: Chained PR 17-21: Fleet repos — PRs #109-#113 (incluidos en T10) — DONE
T12: Chained PR 22-24: Fleet SQLC generated — PRs #114-#116 (incluidos en T10) — DONE
T13: Chained PR 25-29: Maintenance domain (entities, value_objects, application, infra, repos) — PRs #117-#121, Phase 1 — DONE
T14: Chained PR 30-39: Inventory domain (entities, infra, repos, SQLC x6) — PRs #122-#131, Phase 1 — DONE
T15: Chained PR 40-52: Telemetry domain (entities, value_objects, application, infra, repos, SQLC x8) — PRs #132-#144, Phase 2 — DONE
T16: Chained PR 53-58: Telemetry ingestion (config, json+service, concox, nats, timescale, worker) — PRs #145-#150, Phase 2 — DONE
T17: Agregar labels, milestone y assignee a todos los PRs — PRs #95-#150 todos asignados a @ipproyectosysoluciones, label chained-pr, milestone por fase — DONE

## Log

L1: Cerrar PR #93 y #94 sin mergear — hecho (ambos closed, sin merge).
L2: Analizar commit 9844219 — 125 archivos, 35.456 insertions. Ambas ramas (release/infrastructure-phase0, release/fleet-domain) apuntan al commit 9844219.
L3: Crear documento ODD y todo list — hecho.
L4: Crear 58 chained PRs (#95-#150) desde dev, cada uno con archivos específicos del commit 9844219, ~400 líneas máximo (salvo archivos SQLC/entidades indivisibles marcados con ~), tests + docs, sin squash-merge, asignado a @ipproyectosysoluciones, labels chained-pr + contenido, milestones por fase.
L5: Agregar labels, milestone y assignee a todos los PRs #95-#150 — hecho.

## Notes

- PRs con archivos indivisibles >400 líneas (SQLC generados, entidades grandes) marcados con ~ y justificados en el body del PR.
- Los commits del working tree local (release/maintenance-domain con telemetry domain staged y cambios frontend unstaged) son trabajo SEPARADO de los chained PRs y no deben mezclarse.
- Cada PR debe pasar GREEN (go build, go test, typecheck, suite, repo checks) antes de pedir review.
- Los PRs están en estado OPEN, listos para que @ipproyectosysoluciones revise.
