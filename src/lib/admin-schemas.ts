import { z } from "zod";

export const loginSchema = z.object({
  login: z.string().min(1).max(64),
  password: z.string().min(1).max(256),
});

export const articleSchema = z.object({
  slug: z.string().regex(/^[a-z0-9-]{2,120}$/, "slug: только a-z, 0-9 и дефис"),
  title: z.string().min(3).max(300),
  subtitle: z.string().max(500).default(""),
  category: z.string().min(2).max(64),
  excerpt: z.string().max(600).default(""),
  cover_image_url: z.string().max(2000).default(""),
  cover_preview_url: z.string().max(2000).default(""),
  content: z.string().max(200000).default(""),
  status: z.enum(["draft", "published"]),
  published_at: z.string().datetime({ offset: true }).nullable().optional(),
});

export const articlePatchSchema = articleSchema.partial().extend({
  status: z.enum(["draft", "published"]).optional(),
});

export const createUserSchema = z.object({
  login: z.string().regex(/^[A-Za-z0-9_.-]{3,64}$/, "login: 3–64 символа, латиница/цифры/._-"),
  password: z.string().min(8).max(256),
  role: z.enum(["owner", "editor", "moderator"]),
});

export const updateUserSchema = z.object({
  role: z.enum(["owner", "editor", "moderator"]).optional(),
  is_active: z.boolean().optional(),
  password: z.string().min(8).max(256).optional(),
  avatar_url: z.string().max(2000).optional(),
});
