import { registerAs } from '@nestjs/config';
import { getPostgresSslConfig } from './db-ssl';

export default registerAs('database', () => {
  const dbPassword = process.env.DB_PASSWORD;
  if (!dbPassword) {
    throw new Error('DB_PASSWORD is required');
  }

  return {
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT ?? '5432', 10),
    username: process.env.DB_USERNAME || 'postgres',
    password: dbPassword,
    database: process.env.DB_NAME || 'taskforge',
    ssl: getPostgresSslConfig(),
  };
});
