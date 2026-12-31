# PR Checklist - Reglas Obligatorias

> **Este checklist debe cumplirse ANTES de crear cualquier PR. El incumplimiento bloquea el merge.**

---

## 📏 Tamaño del PR

- [ ] **≤ 400 líneas netas** (`git diff --stat base..head` → suma de `+` y `-`)
- [ ] Si el cambio supera 400 líneas → **dividir en chained PRs** (ver sección Chained PRs)
- [ ] Un solo archivo no debe superar 400 líneas

```bash
# Verificar antes de crear PR
git diff --stat origin/dev..HEAD
# Total changed lines debe ser ≤ 400
```

---

## 🏷️ Labels Obligatorios

El PR debe tener **al menos uno de cada categoría**:

| Categoría | Labels válidos | Ejemplo |
|-----------|----------------|---------|
| **Tipo** | `type:feature`, `type:bugfix`, `type:docs`, `type:refactor`, `type:chore`, `type:test`, `type:security` | `type:feature` |
| **Área** | `area:backend`, `area:frontend`, `area:infra`, `area:docs`, `area:security`, `area:telemetry` | `area:backend` |
| **Fase** | `phase-0`, `phase-1`, `phase-2`, `phase-3`, `phase-4`, `phase-5`, `phase-6`, `phase-7` | `phase-1` |
| **Lenguaje** | `go`, `typescript`, `python`, `yaml`, `dockerfile` | `go` |

```bash
# Crear PR con labels
gh pr create --label "type:feature,area:backend,phase-1,go" ...
```

---

## 🎯 Milestone Obligatorio

- [ ] Asignar milestone correspondiente a la fase/roadmap
- [ ] Milestones disponibles: `Phase 0: Foundation`, `Phase 1: Core Domains`, `Phase 2: Telemetry`, etc.

```bash
gh pr create --milestone "Phase 1: Core Domains" ...
```

---

## 👤 Assignee Obligatorio

- [ ] Asignar a `@ipproyectosysoluciones` (owner del repo)

```bash
gh pr create --assignee "@ipproyectosysoluciones" ...
```

---

## 🔗 Chained PRs (para cambios > 400 líneas)

**Regla**: Si el cambio total > 400 líneas → dividir en PRs encadenadas.

### Estructura requerida:
```
Issue Padre: #XXX "Feature: Nombre de la feature"
  ├─ PR 1/3: Core types + interfaces (≤400 líneas)
  ├─ PR 2/3: Implementation + tests (≤400 líneas)
  └─ PR 3/3: Infra + docs (≤400 líneas)
```

### Requisitos por PR:
- [ ] Título: `feat(area): descripción (chained PR X/Y) #issue`
- [ ] Body: Sección `## Depends On` → `#PR-anterior`
- [ ] Body: Sección `## Linked Issue` → `#issue-padre`
- [ ] Cada PR ≤ 400 líneas netas
- [ ] Cada PR compila y testea independientemente

---

## ✅ Checks de Calidad (Deben pasar GREEN)

| Check | Descripción |
|-------|-------------|
| `Quality Gate` | Convencional commits, tamaño archivos, secrets, PR size |
| `Backend Go Lint` | `golangci-lint` sin errores |
| `Backend Go Tests` | Tests unitarios + race detector |
| `Backend Go Build` | `go build ./...` exitoso |
| `CodeQL / analyze (go)` | Análisis estático Go |
| `CodeQL / analyze (javascript-typescript)` | Análisis estático TS |
| `CodeQL / analyze (actions)` | Análisis workflows |
| `Security Scan` | Dependabot + secret scanning |

---

## 🔀 Merge Strategy

- [ ] **Solo `merge` o `rebase`** (NO squash, NO force-push)
- [ ] Historial lineal (rebase preferido)
- [ ] Commits firmados (GPG)
- [ ] No commits de merge en la historia (`Merge branch...`)

```bash
# Rebase local antes de push
git fetch origin
git rebase origin/dev

# Push normal (no --force)
git push origin feature-branch
```

---

## 📋 Template de PR Body (copiar y completar)

```markdown
## Summary
Breve descripción del cambio (1-2 líneas).

## Changes
- **archivo1** (XX líneas) - descripción
- **archivo2** (YY líneas) - descripción

## Tests
- [ ] Tests unitarios agregados/actualizados
- [ ] Tests de integración (si aplica)
- [ ] `go test ./...` pasa localmente

## Chained PRs (si aplica)
- **Parte X de Y** del issue #XXX
- **Depends On**: #PR-anterior
- **Linked Issue**: #issue-padre

## Checklist
- [ ] ≤ 400 líneas netas
- [ ] Labels: type:*, area:*, phase-*, lang:*
- [ ] Milestone asignado
- [ ] Assignee: @ipproyectosysoluciones
- [ ] Convencional commits
- [ ] Rebase sobre origin/dev
- [ ] Todos los checks GREEN
- [ ] No merge commits en historia
```

---

## 🚫 Bloqueadores de Merge (Automáticos)

El merge se **bloquea automáticamente** si:

1. ❌ PR > 400 líneas netas
2. ❌ Falta label de tipo/área/fase/lenguaje
3. ❌ Sin milestone
4. ❌ Sin assignee `@ipproyectosysoluciones`
5. ❌ Commits no convencionales
6. ❌ Checks no GREEN
7. ❌ Merge commits en historia
8. ❌ Force-push detectado

---

## 📚 Referencias

- [CONTRIBUTING.md](CONTRIBUTING.md) - Guía completa de contribución
- [GitHub Rulesets](https://github.com/ipproyectosysoluciones/rutapulso/rules) - Reglas de protección de rama
- [Chained PRs Guide](docs/CHAINED_PRS.md) - Guía detallada de PRs encadenadas