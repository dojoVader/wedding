import { MigrationInterface, QueryRunner } from "typeorm";

export class KudiSms1798623461898 implements MigrationInterface {
    name = 'KudiSms1798623461898'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "sms_messages" DROP COLUMN "units"`);
        await queryRunner.query(`ALTER TABLE "sms_settings" DROP COLUMN "username"`);
        await queryRunner.query(`ALTER TABLE "sms_settings" DROP COLUMN "password"`);
        await queryRunner.query(`ALTER TABLE "sms_messages" ADD "reference" character varying(64)`);
        await queryRunner.query(`ALTER TABLE "sms_messages" ADD "cost" double precision`);
        await queryRunner.query(`ALTER TABLE "sms_messages" ADD "reported_at" TIMESTAMP WITH TIME ZONE`);
        await queryRunner.query(`ALTER TABLE "sms_settings" ADD "token" character varying(255)`);
        await queryRunner.query(`ALTER TABLE "sms_settings" ADD "sender_type" character varying(12) NOT NULL DEFAULT 'promotional'`);
        await queryRunner.query(`ALTER TABLE "sms_settings" ADD "webhook_secret" character varying(64)`);
        await queryRunner.query(`ALTER TABLE "sms_settings" ADD "webhook_site" character varying(255)`);
        await queryRunner.query(`CREATE INDEX "IDX_1731022216385244de04dbcff5" ON "sms_messages"  ("reference") `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP INDEX "public"."IDX_1731022216385244de04dbcff5"`);
        await queryRunner.query(`ALTER TABLE "sms_settings" DROP COLUMN "webhook_site"`);
        await queryRunner.query(`ALTER TABLE "sms_settings" DROP COLUMN "webhook_secret"`);
        await queryRunner.query(`ALTER TABLE "sms_settings" DROP COLUMN "sender_type"`);
        await queryRunner.query(`ALTER TABLE "sms_settings" DROP COLUMN "token"`);
        await queryRunner.query(`ALTER TABLE "sms_messages" DROP COLUMN "reported_at"`);
        await queryRunner.query(`ALTER TABLE "sms_messages" DROP COLUMN "cost"`);
        await queryRunner.query(`ALTER TABLE "sms_messages" DROP COLUMN "reference"`);
        // The SuperTextNG login can't be brought back, so its settings have to be entered again.
        await queryRunner.query(`DELETE FROM "sms_settings"`);
        await queryRunner.query(`ALTER TABLE "sms_settings" ADD "password" character varying(200) NOT NULL`);
        await queryRunner.query(`ALTER TABLE "sms_settings" ADD "username" character varying(100) NOT NULL`);
        await queryRunner.query(`ALTER TABLE "sms_messages" ADD "units" double precision`);
    }

}
