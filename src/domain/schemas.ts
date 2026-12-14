/**
 * Définitions uniques des objets d'Audit Lab.
 * Chaque schéma Zod sert à la fois de type TypeScript et de contrôle à la lecture/écriture.
 * Toute évolution d'un objet commence ici, puis dans docs/DATA_MODEL.md.
 */
import { z } from "zod";

export const SCHEMA_VERSION = 1 as const;

const id = z.string().min(1);
const ms = z.number().int().nonnegative(); // horodatage en millisecondes

/** Champs communs à tous les documents. */
export const metaShape = {
  createdAt: ms,
  createdBy: id,
  updatedAt: ms,
  updatedBy: id,
  deletedAt: ms.nullable().default(null),
  schemaVersion: z.literal(SCHEMA_VERSION).default(SCHEMA_VERSION)
};

// ---------------------------------------------------------------- Référentiels fixes (code)
export const IDEA_STATUSES = ["new", "clarify", "validated", "transformed", "waiting", "rejected"] as const;
export type IdeaStatus = (typeof IDEA_STATUSES)[number];

export const PRIORITIES = ["must", "should", "could", "wont"] as const;
export type Priority = (typeof PRIORITIES)[number];

export const TEMPLATE_KINDS = ["page", "list", "sheet", "frame", "dashboard", "form"] as const;
export type TemplateKind = (typeof TEMPLATE_KINDS)[number];

export const ENTITY_TYPES = ["idea", "module", "businessObject", "screen", "template", "feature"] as const;
export type EntityType = (typeof ENTITY_TYPES)[number];

// ---------------------------------------------------------------- Membres
export const memberSchema = z.object({
  id,
  displayName: z.string().min(1),
  email: z.string().email(),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
  active: z.boolean()
});
export type Member = z.infer<typeof memberSchema>;

// ---------------------------------------------------------------- Idées
export const linkSchema = z.object({ label: z.string().min(1).max(200), url: z.string().url() });

export const ideaSchema = z.object({
  id,
  ref: z.string().regex(/^IDEE-\d{4,}$/),
  title: z.string().trim().min(1).max(200),
  description: z.string().max(5000).default(""),
  problem: z.string().max(5000).default(""),
  desiredBehavior: z.string().max(5000).default(""),
  expectedBenefit: z.string().max(5000).default(""),
  auditStepId: z.string().nullable().default(null),
  moduleId: z.string().nullable().default(null),
  priority: z.enum(PRIORITIES).nullable().default(null),
  status: z.enum(IDEA_STATUSES).default("new"),
  needsDecision: z.boolean().default(false),
  decisionQuestion: z.string().max(1000).default(""),
  tags: z.array(z.string().trim().min(1).max(40)).default([]),
  links: z.array(linkSchema).default([]),
  objectIds: z.array(id).default([]),
  reactions: z.record(z.string(), z.literal(true)).default({}),
  commentCount: z.number().int().nonnegative().default(0),
  ...metaShape
});
export type Idea = z.infer<typeof ideaSchema>;

// ---------------------------------------------------------------- Structure du futur logiciel
export const mapBandSchema = z.object({
  id,
  name: z.string().trim().min(1).max(80),
  subtitle: z.string().max(160).default(""),
  order: z.number(),
  ...metaShape
});
export type MapBand = z.infer<typeof mapBandSchema>;

export const auditStepSchema = z.object({
  id,
  name: z.string().trim().min(1).max(80),
  order: z.number(),
  ...metaShape
});
export type AuditStep = z.infer<typeof auditStepSchema>;

export const moduleSchema = z.object({
  id,
  name: z.string().trim().min(1).max(80),
  short: z.string().trim().min(1).max(3),
  description: z.string().max(2000).default(""),
  objectives: z.array(z.string().min(1).max(300)).default([]),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
  bandId: z.string().nullable().default(null),
  order: z.number(),
  ...metaShape
});
export type Module = z.infer<typeof moduleSchema>;

/** Objet métier : une donnée du futur logiciel, avec UNE source unique. */
export const businessObjectSchema = z.object({
  id,
  name: z.string().trim().min(1).max(80),
  description: z.string().max(1000).default(""),
  sourceModuleId: id,
  userModuleIds: z.array(id).default([]),
  ...metaShape
});
export type BusinessObject = z.infer<typeof businessObjectSchema>;

export const templateSchema = z.object({
  id,
  name: z.string().trim().min(1).max(80),
  kind: z.enum(TEMPLATE_KINDS),
  description: z.string().max(500).default(""),
  ...metaShape
});
export type Template = z.infer<typeof templateSchema>;

export const screenSchema = z.object({
  id,
  name: z.string().trim().min(1).max(80),
  parentId: z.string().nullable().default(null),
  templateId: z.string().nullable().default(null),
  moduleId: z.string().nullable().default(null),
  objectIds: z.array(id).default([]),
  note: z.string().max(3000).default(""),
  order: z.number(),
  ...metaShape
});
export type Screen = z.infer<typeof screenSchema>;

// ---------------------------------------------------------------- Services transverses
export const commentSchema = z.object({
  id,
  entityType: z.enum(ENTITY_TYPES),
  entityId: id,
  parentId: z.string().nullable().default(null), // réponse sur un seul niveau
  body: z.string().trim().min(1).max(5000),
  authorId: id,
  createdAt: ms,
  editedAt: ms.nullable().default(null),
  deletedAt: ms.nullable().default(null)
});
export type Comment = z.infer<typeof commentSchema>;

export const fieldChangeSchema = z.object({ field: z.string(), before: z.unknown(), after: z.unknown() });

export const historyEntrySchema = z.object({
  id,
  at: ms,
  by: id,
  action: z.string().min(1).max(80),
  changes: z.array(fieldChangeSchema).default([])
});
export type HistoryEntry = z.infer<typeof historyEntrySchema>;

export const activitySchema = z.object({
  id,
  at: ms,
  actorId: id,
  verb: z.string().min(1).max(80),
  entityType: z.enum(ENTITY_TYPES),
  entityId: id,
  entityLabel: z.string().max(200)
});
export type Activity = z.infer<typeof activitySchema>;

// ---------------------------------------------------------------- Présence (lot 2)
export const presenceSchema = z.object({
  id, // uid du membre
  ideaId: z.string().nullable(),
  at: ms
});
export type Presence = z.infer<typeof presenceSchema>;

// ---------------------------------------------------------------- Fonctionnalités (V2, lot 6)
export const FEATURE_STATUSES = ["toSpecify", "specifying", "specValidated", "ready", "inDev", "inTest", "done"] as const;
export type FeatureStatus = (typeof FEATURE_STATUSES)[number];

export const SPEC_FIELDS = ["objective", "users", "preconditions", "trigger", "behavior", "businessRules", "interactions", "edgeCases"] as const;
export type SpecField = (typeof SPEC_FIELDS)[number];

export const CERTAINTIES = ["validated", "hypothesis", "open"] as const;
export type Certainty = (typeof CERTAINTIES)[number];

const specShape = Object.fromEntries(SPEC_FIELDS.map((f) => [f, z.string().max(8000).default("")])) as Record<SpecField, z.ZodDefault<z.ZodString>>;

export const featureSchema = z.object({
  id,
  ref: z.string().regex(/^FN-\d{4,}$/),
  title: z.string().trim().min(1).max(200),
  description: z.string().max(5000).default(""),
  status: z.enum(FEATURE_STATUSES).default("toSpecify"),
  ideaIds: z.array(id).default([]),
  primaryModuleId: z.string().nullable().default(null),
  moduleIds: z.array(id).default([]), // autres modules impactés
  screenId: z.string().nullable().default(null),
  auditStepId: z.string().nullable().default(null), // étape du processus d'audit servie
  objectIds: z.array(id).default([]), // données nécessaires
  spec: z.object(specShape).default(Object.fromEntries(SPEC_FIELDS.map((f) => [f, ""])) as Record<SpecField, string>),
  acceptanceCriteria: z.array(z.string().trim().min(1).max(1000)).default([]),
  certainty: z.record(z.string(), z.enum(CERTAINTIES)).default({}),
  validatedBy: z.string().nullable().default(null),
  validatedAt: ms.nullable().default(null),
  commentCount: z.number().int().nonnegative().default(0),
  ...metaShape
});
export type Feature = z.infer<typeof featureSchema>;

// ---------------------------------------------------------------- Contexte projet (V2, lot 7)
export const projectContextSchema = z.object({
  id,
  vision: z.string().max(10000).default(""),
  constraints: z.array(z.string().trim().min(1).max(1000)).default([]),
  decisions: z.array(z.string().trim().min(1).max(1000)).default([]),
  ...metaShape
});
export type ProjectContext = z.infer<typeof projectContextSchema>;

// ---------------------------------------------------------------- Dépendances (V3, lot 8)
export const DEPENDENCY_TYPES = ["requires", "sharesData", "impacts"] as const;
export type DependencyType = (typeof DEPENDENCY_TYPES)[number];

export const dependencySchema = z.object({
  id,
  fromFeatureId: id,
  toFeatureId: id,
  type: z.enum(DEPENDENCY_TYPES),
  note: z.string().max(1000).default(""),
  ...metaShape
});
export type Dependency = z.infer<typeof dependencySchema>;
