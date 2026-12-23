import { MigrationInterface, QueryRunner } from "typeorm";

export class AsoebiOrders1798043492886 implements MigrationInterface {
    name = 'AsoebiOrders1798043492886'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "asoebi_orders" ("id" uuid NOT NULL DEFAULT gen_random_uuid(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "name" character varying(200) NOT NULL, "phone" character varying(16) NOT NULL, "email" character varying(254), "delivery_address" character varying(1000), "items" jsonb NOT NULL, "total" integer NOT NULL, "proof_path" character varying(100) NOT NULL, "proof_type" character varying(40) NOT NULL, "status" character varying(20) NOT NULL DEFAULT 'new', CONSTRAINT "asoebi_orders_status_check" CHECK (status IN ('new', 'confirmed', 'delivered')), CONSTRAINT "asoebi_orders_total_check" CHECK (total > 0), CONSTRAINT "asoebi_orders_items_check" CHECK (jsonb_typeof(items) = 'array' AND jsonb_array_length(items) > 0), CONSTRAINT "PK_5b0cbcf178499f4541497d37574" PRIMARY KEY ("id"))`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP TABLE "asoebi_orders"`);
    }

}
