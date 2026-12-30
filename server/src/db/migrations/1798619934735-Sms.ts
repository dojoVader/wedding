import { MigrationInterface, QueryRunner } from "typeorm";

export class Sms1798619934735 implements MigrationInterface {
    name = 'Sms1798619934735'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "sms_messages" ("id" SERIAL NOT NULL, "destination" character varying(16) NOT NULL, "message" text NOT NULL, "status" character varying(12) NOT NULL DEFAULT 'unconfirmed', "units" double precision, "error" character varying(200), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_6d4cfef86e93e3fde23954d11bc" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "sms_settings" ("id" integer NOT NULL, "username" character varying(100) NOT NULL, "password" character varying(200) NOT NULL, "sender" character varying(11) NOT NULL, "notify_numbers" text array NOT NULL, "text_guests" boolean NOT NULL, "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "CHK_2317890a50d3217617be52db94" CHECK ("id" = 1), CONSTRAINT "PK_e5605e84770b6192b0c4b69d186" PRIMARY KEY ("id"))`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP TABLE "sms_settings"`);
        await queryRunner.query(`DROP TABLE "sms_messages"`);
    }

}
