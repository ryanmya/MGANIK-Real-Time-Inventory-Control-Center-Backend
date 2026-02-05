import { Pool } from 'pg';

const pool = new Pool({
  user: 'postgres',
  host: 'localhost',
  database: 'postgres',
  password: 'Sh1nnK1r@@thrun',
  port: 5432,
});

export default pool;
