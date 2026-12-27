const { z } = require('zod');

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Le nom doit contenir au moins 2 caractères.').max(120),
  email: z.string().trim().toLowerCase().email('Adresse e-mail invalide.').max(180),
  password: z
    .string()
    .min(8, 'Le mot de passe doit contenir au moins 8 caractères.')
    .max(128)
    .regex(/[A-Z]/, 'Le mot de passe doit contenir au moins une majuscule.')
    .regex(/[0-9]/, 'Le mot de passe doit contenir au moins un chiffre.'),
  jobTitle: z.string().trim().max(120).optional().nullable(),
});

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Adresse e-mail invalide.'),
  password: z.string().min(1, 'Le mot de passe est requis.'),
});

const updateProfileSchema = z.object({
  name: z.string().trim().min(2, 'Le nom doit contenir au moins 2 caractères.').max(120).optional(),
  jobTitle: z.string().trim().max(120).optional().nullable(),
  avatarColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/, 'Couleur hexadécimale invalide.').optional(),
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Le mot de passe actuel est requis.'),
  newPassword: z
    .string()
    .min(8, 'Le nouveau mot de passe doit contenir au moins 8 caractères.')
    .max(128)
    .regex(/[A-Z]/, 'Le mot de passe doit contenir au moins une majuscule.')
    .regex(/[0-9]/, 'Le mot de passe doit contenir au moins un chiffre.'),
});

const roleSchema = z.enum(['ADMIN', 'MANAGER', 'MEMBER']);

const updateRoleSchema = z.object({
  role: roleSchema,
});

const updateStatusSchema = z.object({
  isActive: z.boolean(),
});

const idParamSchema = z.object({
  id: z.coerce.number().int().positive('Identifiant invalide.'),
});

module.exports = {
  registerSchema,
  loginSchema,
  updateProfileSchema,
  changePasswordSchema,
  roleSchema,
  updateRoleSchema,
  updateStatusSchema,
  idParamSchema,
};
