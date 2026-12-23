import { MigrationInterface, QueryRunner } from "typeorm";

export class Init1798036363320 implements MigrationInterface {
    name = 'Init1798036363320'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "admin_sessions" ("token_hash" character(64) NOT NULL, "expires_at" TIMESTAMP WITH TIME ZONE NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_820cb9c73b9f2bf3f2fb678d935" PRIMARY KEY ("token_hash"))`);
        await queryRunner.query(`CREATE INDEX "IDX_ce73d53a035a036b02fc45d3f9" ON "admin_sessions"  ("expires_at") `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP INDEX "public"."IDX_ce73d53a035a036b02fc45d3f9"`);
        await queryRunner.query(`DROP TABLE "admin_sessions"`);
    }

}
