import { describe, expect, it } from "vitest";
import { jsonToYaml, yamlToJson } from "@/tools/yaml-to-json/convert";

describe("YAML and JSON", () => {
  it("keeps every digit of a long number both ways", async () => {
    expect(await yamlToJson("id: 12345678901234567890\nrate: 0.12345678901234567891\n")).toBe(
      '{\n  "id": 12345678901234567890,\n  "rate": 0.12345678901234567891\n}',
    );
    expect(await jsonToYaml('{"id":12345678901234567890,"list":[-9007199254740993]}')).toBe(
      "id: 12345678901234567890\nlist:\n  - -9007199254740993\n",
    );
  });

  it("writes a long number used as a key as a string, which JSON requires", async () => {
    expect(await yamlToJson("12345678901234567890: 12345678901234567891\n")).toBe('{\n  "12345678901234567890": 12345678901234567891\n}');
  });

  it("reads other values as before", async () => {
    const yaml = 'port: 8080\nhex: 0x1F\nratio: 1.50\nid: "12345678901234567890"\non: true\nday: 2026-07-01\nnone: ~\n';
    expect(JSON.parse(await yamlToJson(yaml))).toEqual({
      port: 8080, hex: 31, ratio: 1.5, id: "12345678901234567890", on: true, day: "2026-07-01T00:00:00.000Z", none: null,
    });
    expect(await jsonToYaml('{"id":"12345678901234567890","rate":1.5}')).toBe("id: '12345678901234567890'\nrate: 1.5\n");
  });
});
