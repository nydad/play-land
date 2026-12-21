import { readFileSync, writeFileSync } from "node:fs";
const html = readFileSync("index.html", "utf8").replace(
  /<script src="([a-z]+\.js)"><\/script>/g,
  (_, file) => "<script>" + readFileSync(file, "utf8") + "</script>",
);
writeFileSync(process.argv[2] || "K-ipsi.html", html);
