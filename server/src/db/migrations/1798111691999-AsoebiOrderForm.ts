import { MigrationInterface, QueryRunner } from "typeorm";

export class AsoebiOrderForm1798111691999 implements MigrationInterface {
    name = 'AsoebiOrderForm1798111691999'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // Orders placed before this came from everyone's form.
        await queryRunner.query(`ALTER TABLE "asoebi_orders" ADD "form" character varying(20) NOT NULL DEFAULT 'guest'`);
        await queryRunner.query(`ALTER TABLE "asoebi_orders" ADD CONSTRAINT "asoebi_orders_form_check" CHECK (form IN ('guest', 'men', 'women'))`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "asoebi_orders" DROP CONSTRAINT "asoebi_orders_form_check"`);
        await queryRunner.query(`ALTER TABLE "asoebi_orders" DROP COLUMN "form"`);
    }

}
