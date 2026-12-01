import type { z } from "zod";

type Def = { type: string; innerType?: z.ZodType; entries?: Record<string, string> };
const defOf = (s: z.ZodType) => (s as unknown as { _zod: { def: Def } })._zod.def;

/** Unwraps optional/default/nullable wrappers and returns the base zod type. */
export function baseType(schema: z.ZodType): { type: string; optional: boolean; description?: string; values?: string[] } {
  let s = schema;
  let optional = false;
  let description = s.description;
  for (let i = 0; i < 10; i++) {
    const def = defOf(s);
    if ((def.type === "optional" || def.type === "default" || def.type === "nullable") && def.innerType) {
      optional = true;
      s = def.innerType;
      description ??= s.description;
      continue;
    }
    break;
  }
  const def = defOf(s);
  return { type: def.type, optional, description, values: def.type === "enum" && def.entries ? Object.values(def.entries) : undefined };
}

/**
 * Parses `--key value`, `--key=value`, `--flag`, `--no-flag` and `--json '{…}'`
 * into an object, converting values to the types the tool's schema expects.
 */
export function parseArgs(argv: string[], shape: z.ZodRawShape): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (let i = 0; i < argv.length; i++) {
    const tok = argv[i]!;
    if (!tok.startsWith("--")) throw new Error(`Nečekaný argument „${tok}“ — parametry se zadávají jako --nazev hodnota`);
    let key = tok.slice(2);
    let value: string | undefined;
    const eqAt = key.indexOf("=");
    if (eqAt >= 0) {
      value = key.slice(eqAt + 1);
      key = key.slice(0, eqAt);
    }
    if (key === "json") {
      const raw = value ?? argv[++i];
      Object.assign(out, JSON.parse(raw ?? "{}"));
      continue;
    }
    let name = key.replace(/-/g, "_");
    let negated = false;
    if (!(name in shape) && name.startsWith("no_") && name.slice(3) in shape) {
      name = name.slice(3);
      negated = true;
    }
    const field = shape[name] as z.ZodType | undefined;
    if (!field) throw new Error(`Neznámý parametr --${key}. Nápověda: --help`);
    const { type } = baseType(field);
    if (type === "boolean") {
      if (value === undefined && argv[i + 1] !== undefined && /^(true|false|1|0|yes|no)$/i.test(argv[i + 1]!)) value = argv[++i];
      const b = value === undefined ? true : /^(true|1|yes|on)$/i.test(value);
      out[name] = negated ? !b : b;
      continue;
    }
    if (value === undefined) {
      value = argv[++i];
      if (value === undefined) throw new Error(`Chybí hodnota pro --${key}`);
    }
    if (type === "number") {
      const n = Number(value.replace(",", "."));
      if (Number.isNaN(n)) throw new Error(`--${key} musí být číslo`);
      out[name] = n;
    } else {
      out[name] = value;
    }
  }
  return out;
}
