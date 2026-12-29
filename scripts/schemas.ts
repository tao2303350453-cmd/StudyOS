import { z } from "zod";
import { writeFileSync, mkdirSync } from "node:fs";
import { setSchema, packSchema, stateSchema } from "../src/model";
mkdirSync("schemas", { recursive: true });
for (const [name, schema] of Object.entries({
  vocabulary: setSchema,
  subject: packSchema,
  backup: stateSchema.safeExtend({
    filenames: z.record(z.string(), z.string()).optional(),
    attachments: z.record(z.string(), z.string()).optional(),
  }),
})) {
  writeFileSync(
    "schemas/" + name + ".schema.json",
    JSON.stringify(z.toJSONSchema(schema, { io: "input" }), null, 2) + "\n",
  );
}
