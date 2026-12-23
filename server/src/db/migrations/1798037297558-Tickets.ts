import { MigrationInterface, QueryRunner } from "typeorm";

export class Tickets1798037297558 implements MigrationInterface {
    name = 'Tickets1798037297558'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "families" ("id" SERIAL NOT NULL, "name" character varying(100) NOT NULL, "ticket_count" integer NOT NULL, "prefix" character(3) NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "CHK_8fb767bf59f55438cfeba6a193" CHECK ("ticket_count" >= 1), CONSTRAINT "PK_70414ac0c8f45664cf71324b9bb" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "tickets" ("id" SERIAL NOT NULL, "family_id" integer NOT NULL, "number" integer NOT NULL, "code" character varying(32) NOT NULL, "guest_name" character varying(100), "claimed" boolean NOT NULL DEFAULT false, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "UQ_c6e20a830c0f8b571abd331b775" UNIQUE ("code"), CONSTRAINT "UQ_8e02c53ea1be4890ae8e8433fa6" UNIQUE ("family_id", "number"), CONSTRAINT "CHK_7c15c0537cd93b39bb989f7545" CHECK ("number" >= 1), CONSTRAINT "PK_343bc942ae261cf7a1377f48fd0" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_0399765c3b0f22e39461f8dd69" ON "tickets"  ("family_id") `);
        await queryRunner.query(`CREATE TABLE "rsvps" ("id" SERIAL NOT NULL, "name" character varying(100) NOT NULL, "email" character varying(254), "phone" character varying(16) NOT NULL, "family_id" integer NOT NULL, "attending" boolean NOT NULL, "ticket_id" integer, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "UQ_142b6e48ea2a1009ff9e8a3cd8e" UNIQUE ("phone"), CONSTRAINT "REL_ffda9eb0b4f8c7bf03bcd50514" UNIQUE ("ticket_id"), CONSTRAINT "PK_5d5dda5a5f9fc2f6ba17eefbf86" PRIMARY KEY ("id"))`);
        await queryRunner.query(`ALTER TABLE "tickets" ADD CONSTRAINT "FK_0399765c3b0f22e39461f8dd69b" FOREIGN KEY ("family_id") REFERENCES "families"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "rsvps" ADD CONSTRAINT "FK_ad4e3eb1030aef83b8043519dd5" FOREIGN KEY ("family_id") REFERENCES "families"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "rsvps" ADD CONSTRAINT "FK_ffda9eb0b4f8c7bf03bcd505141" FOREIGN KEY ("ticket_id") REFERENCES "tickets"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "rsvps" DROP CONSTRAINT "FK_ffda9eb0b4f8c7bf03bcd505141"`);
        await queryRunner.query(`ALTER TABLE "rsvps" DROP CONSTRAINT "FK_ad4e3eb1030aef83b8043519dd5"`);
        await queryRunner.query(`ALTER TABLE "tickets" DROP CONSTRAINT "FK_0399765c3b0f22e39461f8dd69b"`);
        await queryRunner.query(`DROP TABLE "rsvps"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_0399765c3b0f22e39461f8dd69"`);
        await queryRunner.query(`DROP TABLE "tickets"`);
        await queryRunner.query(`DROP TABLE "families"`);
    }

}
