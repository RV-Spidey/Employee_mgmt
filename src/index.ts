import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { PrismaClient } from '@prisma/client';
import employeesRouter from './routes/employees';

const app = express();
const prisma = new PrismaClient();

app.use(express.json());
app.use(cors({ origin: ['http://localhost:5173'], credentials: false }));

app.get('/health', async (_req, res) => {
  try {
    // light DB check
    await prisma.$queryRaw`SELECT 1`;
    res.json({ status: 'ok' });
  } catch (err) {
    res.status(500).json({ status: 'error' });
  }
});

app.use('/employees', employeesRouter);

const port = Number(process.env.PORT || 4000);
app.listen(port, () => {
  // eslint-disable-next-line no-console
  console.log(`Server listening on http://localhost:${port}`);
});


