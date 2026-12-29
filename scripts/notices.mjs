import { readFileSync, readdirSync, writeFileSync, existsSync } from "node:fs";
const read = (p) => readFileSync(p, "utf8");
const packages = JSON.parse(read("package-lock.json")).packages;
let out = "StudyOS — third-party notices\n";
for (const [dir, p] of Object.entries(packages)) {
  if (!dir || p.dev || !existsSync(dir)) continue;
  const name = dir.split("node_modules/").pop();
  out += "\n\n=== " + name + " " + p.version + " · " + p.license + " ===\n";
  for (const f of readdirSync(dir).filter((f) =>
    /^(license|licence|copying|notice|third_party_licenses)(\..*)?$/i.test(f),
  )) {
    out += read(dir + "/" + f) + "\n";
  }
}
out += read("node_modules/opencc-js/LICENSES/Apache-2.0.txt");
writeFileSync("dist/THIRD_PARTY_NOTICES.txt", out);
