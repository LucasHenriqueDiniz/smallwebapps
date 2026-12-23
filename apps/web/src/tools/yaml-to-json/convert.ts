import type { Type } from "js-yaml";
import { keepLongNumber, parseExactJson, stringifyExact, unmarkNumbers } from "@/lib/exact-json";

type Yaml = typeof import("js-yaml") & {
  /** Exported by js-yaml and left out of its type definitions. */
  types: Record<"int" | "float", Type>;
};

const loadYaml = async () => (await import("js-yaml")) as Yaml;

export async function yamlToJson(input: string): Promise<string> {
  const yaml = await loadYaml();
  // Same tags as js-yaml's own types, so these take their place in the schema.
  const exact = (name: "int" | "float") =>
    new yaml.Type(`tag:yaml.org,2002:${name}`, {
      kind: "scalar",
      resolve: yaml.types[name].resolve,
      construct: (text: string) => keepLongNumber(text) ?? yaml.types[name].construct(text),
    });
  const schema = yaml.DEFAULT_SCHEMA.extend({ implicit: [exact("int"), exact("float")] });
  return stringifyExact(yaml.load(input, { schema }), 2);
}

export async function jsonToYaml(input: string): Promise<string> {
  const yaml = await loadYaml();
  return unmarkNumbers(yaml.dump(parseExactJson(input)));
}
