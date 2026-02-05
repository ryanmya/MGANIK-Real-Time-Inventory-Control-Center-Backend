import express from 'express'
import cors from 'cors'
import dotenv from 'dotenv'
import pool from './database/db'
// import inventoryRoutes from './routes/inventory'

dotenv.config()

const app = express()

app.use(cors())
app.use(express.json())

// app.use('/inventory', inventoryRoutes)

app.get('/health', (_, res) => {

    res.json({ status: 'ok' })

})

app.get('/get-inventory', async (_, res) => {

    try {

        const result = await pool.query(`SELECT 
    inventory.id,
    inventory.name,
    inventory.stock,
    categories.name AS category
FROM inventory
JOIN categories ON inventory.category_id = categories.id;
`)

        res.json(result.rows)
    } catch (error) {
        console.error(error)
        res.status(500).send('Server Error')
    }
})

app.post('/inventory/:id/subtract', async (_, res) => {
  const { id } = _.params;
  const { amount } = _.body; // number to subtract

  if (!amount || amount <= 0) return res.status(400).json({ error: 'Invalid amount' });

  const client = await pool.connect();

  try {
    await client.query('BEGIN'); // start transaction

    // Lock the row for update
    const { rows } = await client.query(
      'SELECT stock FROM inventory WHERE id = $1 FOR UPDATE',
      [id]
    );

    if (rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Item not found' });
    }

    const currentStock = rows[0].stock;

    if (currentStock < amount) {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: 'Not enough stock' });
    }

    // Update stock
    const { rows: updated } = await client.query(
      'UPDATE inventory SET stock = stock - $1 WHERE id = $2 RETURNING *',
      [amount, id]
    );

    await client.query('COMMIT');

    res.json(updated[0]);
  } catch (err) {
    await client.query('ROLLBACK');
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  } finally {
    client.release();
  }
});

app.listen(3001, () => {
    console.log('Backend running on http://localhost:3001')
})
