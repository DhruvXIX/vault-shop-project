import { z } from "zod";

export const categoryKindSchema = z.enum(["FILM", "GAME", "MUSIC", "BOOK", "OTHER"]);
export type CategoryKind = z.infer<typeof categoryKindSchema>;

export const conditionSchema = z.enum(["NEW", "LIKE_NEW", "VERY_GOOD", "GOOD", "ACCEPTABLE"]);
export type ProductCondition = z.infer<typeof conditionSchema>;

const filmAttributes = z.object({
  format: z.enum(["DVD", "BLU_RAY", "UHD_4K", "OTHER"]),
  region: z.enum(["1", "2", "3", "4", "A", "B", "C", "FREE"]),
  runtimeMinutes: z.number().int().positive().optional(),
  studio: z.string().max(120).optional(),
  releaseYear: z.number().int().min(1900).max(2100).optional(),
});

const gameAttributes = z.object({
  platform: z.string().min(1).max(60),
  completeness: z.enum(["LOOSE", "BOXED", "CIB", "SEALED"]),
  region: z.enum(["PAL", "NTSC_U", "NTSC_J"]).optional(),
  publisher: z.string().max(120).optional(),
  releaseYear: z.number().int().min(1970).max(2100).optional(),
});

const musicAttributes = z.object({
  format: z.enum(["VINYL", "CD", "CASSETTE"]),
  speed: z.enum(["33", "45"]).optional(),
  pressing: z.string().max(120).optional(),
  label: z.string().max(120).optional(),
});

const bookAttributes = z.object({
  format: z.enum(["HARDCOVER", "PAPERBACK"]),
  isbn: z.string().max(20).optional(),
  publisher: z.string().max(120).optional(),
  pages: z.number().int().positive().optional(),
});

export const attributeSchemas = {
  FILM: filmAttributes,
  GAME: gameAttributes,
  MUSIC: musicAttributes,
  BOOK: bookAttributes,
  OTHER: z.record(z.union([z.string(), z.number(), z.boolean(), z.null()])),
} satisfies Record<CategoryKind, z.ZodTypeAny>;

export function parseAttributes(kind: CategoryKind, value: unknown) {
  return attributeSchemas[kind].parse(value ?? {});
}
