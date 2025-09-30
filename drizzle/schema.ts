import { pgTable, text, timestamp, uuid, integer, numeric, jsonb, pgEnum } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

export const memberRole = pgEnum('member_role', ['owner', 'admin', 'member']);
export const artifactType = pgEnum('artifact_type', [
  'summary',
  'brand_tone',
  'messaging',
  'positioning',
  'promo',
]);
export const runStatus = pgEnum('run_status', ['pending', 'running', 'succeeded', 'failed']);
export const simulationType = pgEnum('simulation_type', ['pitch', 'emotional', 'marketing', 'persona']);

export const users = pgTable('users', {
  id: uuid('id').primaryKey().defaultRandom(),
  email: text('email').notNull().unique(),
  name: text('name'),
  imageUrl: text('image_url'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const workspaces = pgTable('workspaces', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: text('name').notNull(),
  slug: text('slug').notNull().unique(),
  createdByUserId: uuid('created_by_user_id').notNull().references(() => users.id),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const workspaceMembers = pgTable('workspace_members', {
  workspaceId: uuid('workspace_id').notNull().references(() => workspaces.id),
  userId: uuid('user_id').notNull().references(() => users.id),
  role: memberRole('role').notNull().default('member'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const businessProfiles = pgTable('business_profiles', {
  id: uuid('id').primaryKey().defaultRandom(),
  workspaceId: uuid('workspace_id').notNull().references(() => workspaces.id).unique(),
  identifier: text('identifier').notNull(),
  oneLiner: text('one_liner').notNull(),
  targetMarket: text('target_market'),
  coreNeed: text('core_need'),
  valueProposition: text('value_proposition'),
  shortTermGoals: text('short_term_goals'),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

export const artifacts = pgTable('artifacts', {
  id: uuid('id').primaryKey().defaultRandom(),
  workspaceId: uuid('workspace_id').notNull().references(() => workspaces.id),
  type: artifactType('type').notNull(),
  version: integer('version').notNull().default(1),
  title: text('title'),
  contentMd: text('content_md'),
  contentJson: jsonb('content_json'),
  blobUrl: text('blob_url'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const personas = pgTable('personas', {
  id: uuid('id').primaryKey().defaultRandom(),
  workspaceId: uuid('workspace_id').notNull().references(() => workspaces.id),
  name: text('name').notNull(),
  assumptions: text('assumptions'),
  evidence: text('evidence'),
  realismScore: numeric('realism_score', { precision: 5, scale: 2 }),
  embedding: jsonb('embedding'), // switch to pgvector later
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const conversations = pgTable('conversations', {
  id: uuid('id').primaryKey().defaultRandom(),
  workspaceId: uuid('workspace_id').notNull().references(() => workspaces.id),
  title: text('title'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const flowRuns = pgTable('flow_runs', {
  id: uuid('id').primaryKey().defaultRandom(),
  workspaceId: uuid('workspace_id').notNull().references(() => workspaces.id),
  playbookKey: text('playbook_key').notNull(),
  playbookVersion: text('playbook_version').notNull(),
  status: runStatus('status').notNull().default('pending'),
  currentStep: text('current_step'),
  inputJson: jsonb('input_json'),
  outputJson: jsonb('output_json'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

export const simulationRuns = pgTable('simulation_runs', {
  id: uuid('id').primaryKey().defaultRandom(),
  workspaceId: uuid('workspace_id').notNull().references(() => workspaces.id),
  type: simulationType('type').notNull(),
  status: runStatus('status').notNull().default('pending'),
  configJson: jsonb('config_json'),
  resultsJson: jsonb('results_json'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

export const evaluationFormTemplates = pgTable('evaluation_form_templates', {
  id: uuid('id').primaryKey().defaultRandom(),
  // if workspaceId is null, template is global/default
  workspaceId: uuid('workspace_id').references(() => workspaces.id),
  key: text('key').notNull().unique(),
  schemaJson: jsonb('schema_json').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const evaluationFormResponses = pgTable('evaluation_form_responses', {
  id: uuid('id').primaryKey().defaultRandom(),
  workspaceId: uuid('workspace_id').notNull().references(() => workspaces.id),
  simulationRunId: uuid('simulation_run_id').notNull().references(() => simulationRuns.id),
  personaId: uuid('persona_id').references(() => personas.id),
  templateKey: text('template_key').notNull(),
  responsesJson: jsonb('responses_json').notNull(),
  scoresJson: jsonb('scores_json'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const embeddings = pgTable('embeddings', {
  id: uuid('id').primaryKey().defaultRandom(),
  workspaceId: uuid('workspace_id').notNull().references(() => workspaces.id),
  sourceTable: text('source_table').notNull(),
  sourceId: uuid('source_id').notNull(),
  embedding: jsonb('embedding').notNull(), // switch to pgvector later
  metadataJson: jsonb('metadata_json'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const usersRelations = relations(users, ({ many }) => ({
  memberships: many(workspaceMembers),
}));

export const workspacesRelations = relations(workspaces, ({ many, one }) => ({
  members: many(workspaceMembers),
  businessProfile: one(businessProfiles),
  artifacts: many(artifacts),
  personas: many(personas),
  conversations: many(conversations),
  flowRuns: many(flowRuns),
  simulationRuns: many(simulationRuns),
}));


