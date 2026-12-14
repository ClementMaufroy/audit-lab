# Modèle de données

Source de vérité du code : `src/domain/schemas.ts`. Ce document doit rester aligné avec lui.

## Principes
- Une seule source de vérité ; relations inverses et flux entre modules **calculés**, jamais stockés.
- Références par identifiant technique, jamais par nom.
- Référence lisible des idées (`IDEE-0042`) attribuée par le compteur `counters/ideas`.
- Champs communs : `createdAt, createdBy, updatedAt, updatedBy, deletedAt, schemaVersion` (horodatages en ms).

## Collections (MVP)

| Collection | Champs | Remarques |
|---|---|---|
| `members/{uid}` | `displayName, email, color, active` | Gérée dans la console Firebase uniquement |
| `ideas/{id}` | `ref, title, description, problem, desiredBehavior, expectedBenefit, auditStepId, moduleId, priority, status, needsDecision, decisionQuestion, tags[], links[{label,url}], objectIds[], reactions{uid:true}, commentCount` | Corbeille ; `ref` immuable |
| `modules/{id}` | `name, short, description, objectives[], color, bandId, order` | Pas de champ « dépendances » (calculées) |
| `mapBands/{id}` | `name, subtitle, order` | Étapes (colonnes) de la cartographie |
| `auditSteps/{id}` | `name, order` | Étapes du processus d'audit |
| `businessObjects/{id}` | `name, description, sourceModuleId, userModuleIds[]` | Une seule source ; la source n'est jamais lectrice |
| `templates/{id}` | `name, kind, description` | `kind` ∈ page, list, sheet, frame, dashboard, form |
| `screens/{id}` | `name, parentId, templateId, moduleId, objectIds[], note, order` | Arborescence sans cycle |
| `comments/{id}` | `entityType, entityId, parentId, body, authorId, createdAt, editedAt, deletedAt` | Réponse sur un niveau |
| `{collection}/{id}/history/{hid}` | `at, by, action, changes[{field,before,after}]` | Ajout seul |
| `activity/{id}` | `at, actorId, verb, entityType, entityId, entityLabel` | Ajout seul |
| `counters/{name}` | `next` | +1 uniquement |
| `presence/{uid}` | `ideaId, at` | Fiche consultée ; chacun n'écrit que la sienne ; valable 2 min |

Mots-clés : stockés sur les idées ; la liste et la fusion des doublons sont calculées.
Statuts, transitions et échelle MoSCoW : dans le code (`src/domain/workflows.ts`), fixes (D14).

## Règles d'intégrité (`src/domain/integrity.ts`)
- Module supprimable seulement s'il ne porte aucune idée et n'est la source d'aucune donnée ; sinon fusion.
- Fusion de modules : idées, écrans, sources et lecteurs d'objets re-pointés ; objectifs repris ; une transaction.
- Étape de cartographie / d'audit, objet métier, gabarit : non supprimables s'ils sont utilisés.
- Écran : pas de cycle ; non supprimable s'il a des sous-écrans.
- Alerte sur une idée dont le module lit une donnée sans en être déclaré lecteur (`undeclaredReads`).

## V2 et V3 (lots 6 à 9)

| Collection | Champs | Remarques |
|---|---|---|
| `features/{id}` | `ref (FN-0001), title, description, status, ideaIds[], primaryModuleId, moduleIds[], screenId, auditStepId, objectIds[], spec{objective, users, preconditions, trigger, behavior, businessRules, interactions, edgeCases}, acceptanceCriteria[], certainty{rubrique: validated\|hypothesis\|open}, validatedBy, validatedAt, commentCount` | Corbeille ; `ref` immuable ; rubriques écrites une à une (`spec.x`) ; listes en ajout/retrait atomique |
| `features/{id}/history/{hid}` | comme les idées | Ajout seul |
| `dependencies/{id}` | `fromFeatureId, toFeatureId, type (requires\|sharesData\|impacts), note` | « from nécessite to » ; pas de boucle (vérifiée par la couche métier) ; jamais vers soi-même (règles) |
| `project/context` | `vision, constraints[], decisions[]` | Document unique, jamais supprimé |
| `counters/features` | `next` | +1 à +20 (transformation d'une idée en plusieurs fonctionnalités) |

Les commentaires acceptent `entityType = "feature"`.
