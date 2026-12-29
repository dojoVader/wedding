import { MigrationInterface, QueryRunner } from "typeorm";

export class GuestPhotos1798558666863 implements MigrationInterface {
    name = 'GuestPhotos1798558666863'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "guest_photos" ("id" uuid NOT NULL DEFAULT gen_random_uuid(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_34c47f0e3b86283f1ca343682b5" PRIMARY KEY ("id"))`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP TABLE "guest_photos"`);
    }

}
