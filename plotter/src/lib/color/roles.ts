import type { PaletteDefinition, PaletteRole, PaletteRoleMap } from './types.ts';

export const PALETTE_ROLES = [
  'paper',
  'ink',
  'background',
  'foreground',
  'fill',
  'line',
  'stroke',
  'base',
  'accent',
  'highlight',
  'shadow',
  'texture',
  'ui',
] as const satisfies readonly PaletteRole[];

export function getPaletteRole<TColor>(
  roles: PaletteRoleMap<TColor>,
  role: PaletteRole,
): TColor | readonly TColor[] | undefined {
  return roles[role];
}

export function getPaletteRoleColors<TColor>(roles: PaletteRoleMap<TColor>, role: PaletteRole): readonly TColor[] {
  const value = roles[role];
  if (value === undefined) return [];
  if (Array.isArray(value)) return value as readonly TColor[];
  return [value as TColor];
}

export function resolvePaletteRoles<TColor>(
  definition: PaletteDefinition<TColor>,
  defaults: PaletteRoleMap<TColor> = {},
): PaletteRoleMap<TColor> {
  return { ...defaults, ...definition.roles };
}
