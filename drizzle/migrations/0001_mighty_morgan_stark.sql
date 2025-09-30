ALTER TABLE "embeddings" ALTER COLUMN "embedding" SET DATA TYPE vector(1536);--> statement-breakpoint
ALTER TABLE "personas" ALTER COLUMN "embedding" SET DATA TYPE vector(1536);