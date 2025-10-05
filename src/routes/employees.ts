import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import { z } from 'zod';

const prisma = new PrismaClient();
const router = Router();

const employeeSchema = z.object({
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  email: z.string().email(),
  department: z.string().min(1),
  salary: z.number().nonnegative(),
});

router.get('/', async (_req, res) => {
  const employees = await prisma.employee.findMany({ orderBy: { createdAt: 'desc' } });
  res.json(employees);
});

router.get('/:id', async (req, res) => {
  const employee = await prisma.employee.findUnique({ where: { id: req.params.id } });
  if (!employee) return res.status(404).json({ message: 'Not found' });
  res.json(employee);
});

router.post('/', async (req, res) => {
  const parse = employeeSchema.safeParse(req.body);
  if (!parse.success) return res.status(400).json({ errors: parse.error.flatten() });
  const { firstName, lastName, email, department, salary } = parse.data;
  try {
    const created = await prisma.employee.create({
      data: { firstName, lastName, email, department, salary },
    });
    res.status(201).json(created);
  } catch (e: any) {
    if (e.code === 'P2002') return res.status(409).json({ message: 'Email already exists' });
    res.status(500).json({ message: 'Internal error' });
  }
});

router.put('/:id', async (req, res) => {
  const parse = employeeSchema.partial().safeParse(req.body);
  if (!parse.success) return res.status(400).json({ errors: parse.error.flatten() });
  try {
    const updated = await prisma.employee.update({
      where: { id: req.params.id },
      data: parse.data,
    });
    res.json(updated);
  } catch (e: any) {
    if (e.code === 'P2025') return res.status(404).json({ message: 'Not found' });
    if (e.code === 'P2002') return res.status(409).json({ message: 'Email already exists' });
    res.status(500).json({ message: 'Internal error' });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    await prisma.employee.delete({ where: { id: req.params.id } });
    res.status(204).send();
  } catch (e: any) {
    if (e.code === 'P2025') return res.status(404).json({ message: 'Not found' });
    res.status(500).json({ message: 'Internal error' });
  }
});

export default router;



