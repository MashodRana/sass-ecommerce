-- AlterTable
ALTER TABLE "tenants"
ADD COLUMN "setup_completed" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "users"
ADD COLUMN "auth_version" INTEGER NOT NULL DEFAULT 0;
