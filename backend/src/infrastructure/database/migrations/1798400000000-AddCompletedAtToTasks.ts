
import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddCompletedAtToTasks1798400000000
  implements MigrationInterface {
  name = 'AddCompletedAtToTasks1798400000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "tasks"
      ADD COLUMN "completed_at" timestamptz
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "tasks"
      DROP COLUMN "completed_at"
    `);
  }
}
