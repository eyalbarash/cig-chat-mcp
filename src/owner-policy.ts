import { z } from 'zod';
const text = z.string().trim().min(1).max(500).nullable();
const website = z
  .string()
  .trim()
  .url()
  .max(2000)
  .refine((v) => {
    try {
      const u = new URL(v);
      return ['http:', 'https:'].includes(u.protocol) && !u.username && !u.password;
    } catch {
      return false;
    }
  })
  .nullable();
const country = z
  .string()
  .trim()
  .regex(/^[a-zA-Z]{2}$/)
  .nullable();
export const clientFields = {
  hp_tax_id: text.optional(),
  vat_number: text.optional(),
  website: website.optional(),
  country_code: country.optional(),
};
export const clientCreateFields = { name: z.string().trim().min(1).max(300), ...clientFields };
export const contactFields = {
  first_name: text.optional(),
  last_name: text.optional(),
  full_name: text.optional(),
  email: z.string().trim().email().max(320).nullable().optional(),
  phone: z
    .string()
    .trim()
    .min(7)
    .max(32)
    .regex(/^[+0-9 ()-]+$/)
    .nullable()
    .optional(),
  role: text.optional(),
  company_hint: text.optional(),
};
export const leadFields = {
  win_probability: z.number().int().min(0).max(100).nullable().optional(),
  preferred_plan_slug: z
    .string()
    .trim()
    .min(1)
    .max(80)
    .regex(/^[a-z0-9][a-z0-9_-]*$/)
    .nullable()
    .optional(),
  monthly_inquiries_range: z
    .enum(['עד 1000', 'בין 1000-5000', 'בין 5000-10000', 'מעל 10000'])
    .nullable()
    .optional(),
  referral_source: text.optional(),
  hp_tax_id: text.optional(),
  industry: text.optional(),
  employees_range: z.enum(['1-5', '6-20', '21-50', '51+']).nullable().optional(),
  website: website.optional(),
  city: text.optional(),
  years_active: z.number().int().min(0).max(200).nullable().optional(),
  monthly_budget_ils: z.number().min(0).max(1e9).nullable().optional(),
  agents_count: z.number().int().min(0).max(1e6).nullable().optional(),
  monthly_conversations: z.number().int().min(0).max(1e9).nullable().optional(),
  main_need: z.string().trim().min(1).max(2000).nullable().optional(),
  current_competitor: text.optional(),
  urgency: z.enum(['now', 'quarter', 'exploring']).nullable().optional(),
  contact_role: text.optional(),
  is_decision_maker: z.boolean().nullable().optional(),
  preferred_channel: z.enum(['whatsapp', 'phone', 'email']).nullable().optional(),
  preferred_hours: text.optional(),
};
const draftName = z
  .string()
  .trim()
  .min(1)
  .max(160)
  .regex(/^[^<>\u0000-\u001f]+$/u);
export const featureFields = {
  name_he: draftName.optional(),
  name_en: draftName.nullable().optional(),
  description_he: z
    .string()
    .trim()
    .min(1)
    .max(700)
    .regex(/^[^<>]+$/u)
    .nullable()
    .optional(),
  category: z
    .enum(['basic', 'channel', 'integration', 'automation', 'analytics', 'support', 'platform'])
    .optional(),
  sort_order: z.number().int().min(0).max(99999).optional(),
  icon: z
    .string()
    .regex(/^ti-[a-z0-9-]{1,60}$/)
    .nullable()
    .optional(),
};
export const featureCreate = {
  ...featureFields,
  key: z
    .string()
    .trim()
    .regex(/^[a-z][a-z0-9_.-]{1,79}$/),
  name_he: draftName,
};
export const supplierFields = {
  description: text.optional(),
  first_name: text.optional(),
  last_name: text.optional(),
  website: website.optional(),
  address_country: text.optional(),
  address_street: text.optional(),
  address_no: text.optional(),
  address_zip: text.optional(),
  address_city: text.optional(),
};
export const supplierCreate = { name: z.string().trim().min(1).max(160), ...supplierFields };
export const radarLabel = { label: z.string().trim().min(1).max(120).nullable() };
