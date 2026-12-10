const path = require("path");
const { transformPSGCData } = require("./src/psgcTransformer");
const { writeAllPSGCEndpoints } = require("./src/psgcWriter");

const run = (psgcJsonDataPath, outputRoot = "public") => {
  if (!psgcJsonDataPath) {
    throw new Error("Missing required argument: path to PSGC JSON data file.");
  }

  const resolvedPath = path.resolve(process.cwd(), psgcJsonDataPath);
  const psgcJsonData = require(resolvedPath);

  console.log("Transforming PSGC data...");
  const datasets = transformPSGCData(psgcJsonData);

  console.log("Writing PSGC endpoints...");
  writeAllPSGCEndpoints(datasets, outputRoot);
  console.log("Done...");
};

if (require.main === module) {
  const [psgcJsonDataPath] = process.argv.slice(2);
  run(psgcJsonDataPath);
}

module.exports = { run };
