const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { z } = require('zod');
const { env } = require('../../config/env');
const { prisma } = require('../../config/prisma');
const { asyncHandler } = require('../../utils/asyncHandler');
const { validateRequest } = require('../../middleware/validateRequest');

const router = express.Router();

const loginSchema = z.object({
  body: z.object({
    email: z.string().email(),
    password: z.string().min(8)
  }),
  params: z.object({}),
  query: z.object({})
});

router.post('/login', validateRequest(loginSchema), asyncHandler(async (req, res) => {
  const { email, password } = req.validated.body;
  const user = await prisma.user.findUnique({
    where: { email: email.toLowerCase() },
    include: {
      role: {
        include: {
          permissions: {
            include: { permission: true }
          }
        }
      }
    }
  });

  const isPasswordValid = user && user.isActive && await bcrypt.compare(password, user.passwordHash);

  if (!isPasswordValid) {
    return res.status(401).json({
      error: { message: 'Invalid email or password', statusCode: 401 }
    });
  }

  const permissions = user.role.permissions.map(({ permission }) => permission.key);
  const token = jwt.sign(
    {
      sub: user.id,
      email: user.email,
      role: user.role.name,
      permissions
    },
    env.jwtSecret,
    { expiresIn: '8h' }
  );

  res.json({
    data: {
      token,
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role.name,
        permissions
      }
    }
  });
}));

router.post('/logout', (req, res) => {
  res.status(204).send();
});

module.exports = router;
