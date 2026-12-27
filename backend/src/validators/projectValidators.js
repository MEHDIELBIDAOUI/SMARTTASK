const { z } = require('zod');

const dateStringSchema = z
  .union([z.string().datetime({ offset: true }), z.string().regex(/^\d{4}-\d{2}-\d{2}$/), z.null()])
  .optional()
  .transform((val) => {
    if (val === undefined) return undefined;
    if (val === null || val === '') return null;
    return new Date(val);
  });

const projectStatusEnum = z.enum(['PLANNED', 'ACTIVE', 'COMPLETED', 'ARCHIVED']);

const createProjectSchema = z.object({
  name: z.string().trim().min(2, 'Le nom du projet est requis.').max(160),
  description: z.string().trim().max(2000).optional().nullable(),
  status: projectStatusEnum.optional().default('ACTIVE'),
  startDate: dateStringSchema,
  endDate: dateStringSchema,
  managerId: z.coerce.number().int().positive().optional(),
  memberIds: z.array(z.coerce.number().int().positive()).optional().default([]),
}).refine(
  (data) => !(data.startDate && data.endDate && data.endDate < data.startDate),
  { message: 'La date de fin doit être postérieure à la date de début.', path: ['endDate'] }
);

const updateProjectSchema = z.object({
  name: z.string().trim().min(2).max(160).optional(),
  description: z.string().trim().max(2000).optional().nullable(),
  status: projectStatusEnum.optional(),
  startDate: dateStringSchema,
  endDate: dateStringSchema,
  managerId: z.coerce.number().int().positive().optional(),
}).refine(
  (data) => !(data.startDate && data.endDate && data.endDate < data.startDate),
  { message: 'La date de fin doit être postérieure à la date de début.', path: ['endDate'] }
);

const addMemberSchema = z.object({
  userId: z.coerce.number().int().positive('Identifiant utilisateur invalide.'),
});

const memberParamSchema = z.object({
  id: z.coerce.number().int().positive(),
  userId: z.coerce.number().int().positive(),
});

module.exports = {
  createProjectSchema,
  updateProjectSchema,
  addMemberSchema,
  memberParamSchema,
};
