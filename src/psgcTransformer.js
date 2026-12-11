const R = require("ramda");
const { titleCase } = require("title-case");

const ISLAND_GROUPS = ["luzon", "visayas", "mindanao"];
const LUZON_PREFIXES = ["01", "02", "03", "04", "05", "13", "14", "17"];
const VISAYAS_PREFIXES = ["06", "07", "08", "18"];
const MINDANAO_PREFIXES = ["09", "10", "11", "12", "16", "19"];

const ACRONYM_REGIONS = [
  "CALABARZON",
  "MIMAROPA",
  "SOCCSKSARGEN",
  "ARMM",
  "BARMM",
  "NCR",
  "CAR",
  "MIMAROPA Region",
];

const generateIslandGroupCodeNames = R.map((ig) => ({
  code: ig,
  name: `${R.toUpper(R.head(ig))}${R.tail(ig)}`,
}));

const filterByGeographicLevel = (geographicLevel, data) => {
  const targets = (
    Array.isArray(geographicLevel) ? geographicLevel : [geographicLevel]
  ).map((lvl) => lvl.toString().trim().toLowerCase());

  return R.filter((item) => {
    if (!item || !item.geographicLevel) return false;
    return targets.includes(
      item.geographicLevel.toString().trim().toLowerCase()
    );
  }, data);
};

const selectIslandGroupCode = (code, fallback10DigitCode) => {
  const target = code || fallback10DigitCode;
  if (!target) return undefined;

  const prefix = target.toString().trim().padStart(9, "0").slice(0, 2);

  if (LUZON_PREFIXES.includes(prefix)) return "luzon";
  if (VISAYAS_PREFIXES.includes(prefix)) return "visayas";
  if (MINDANAO_PREFIXES.includes(prefix)) return "mindanao";
  return undefined;
};

const getCodes = R.pluck("code");

const splitRegionName = (rawName) => {
  let [matchedRegionName, matchedName] = R.match(/([a-z-\s]+)/gi, rawName);

  if (!matchedName && R.test(/mimaropa/i, matchedRegionName)) {
    matchedName = matchedRegionName;
  }

  let cleanedName = matchedName;
  if (!R.includes(matchedName, ACRONYM_REGIONS)) {
    cleanedName = titleCase(R.toLower(R.trim(matchedName)));
  }

  let cleanedRegionName = R.replace(
    /^region/i,
    "Region",
    R.trim(matchedRegionName)
  );

  if (matchedRegionName === "MIMAROPA Region") {
    cleanedRegionName = matchedRegionName;
  } else if (!R.test(/^region/i, matchedRegionName)) {
    cleanedRegionName = titleCase(R.toLower(R.trim(matchedRegionName)));
  }

  return [cleanedName, cleanedRegionName];
};

const resolveParentCode = (code, sliceLength, validCodes) => {
  if (!code) return false;
  const candidate = R.take(sliceLength, code).padEnd(9, "0");
  return R.includes(candidate, validCodes) ? candidate : "";
};

const normalizeCode = (data) => {
  if (data.code) return data.code.toString().trim();
  if (data.psgc10DigitCode) return data.psgc10DigitCode.toString().trim();
  return "";
};

const isCapital = R.anyPass([
  R.pathSatisfies(R.both(R.is(String), R.test(/\bCapital\b/i)), ['status']),
  R.pathSatisfies(R.both(R.is(String), R.test(/\s\(Capital\)$/)), ['name'])
]);

const fixJSONData = ({
  jsonData,
  type,
  provincesPSGCCodes = [],
  districtsPSGCCodes = [],
  municipalitiesPSGCCodes = [],
  subMunicipalitiesPSGCCodes = [],
  citiesPSGCCodes = [],
}) => {
  switch (type) {
    case "regions":
      return R.map((data) => {
        const code = normalizeCode(data);
        const psgc10DigitCode = data.psgc10DigitCode
          ? data.psgc10DigitCode.toString()
          : "";
        const [name, regionName] = splitRegionName(data.name);
        return {
          code,
          name,
          regionName,
          islandGroupCode: selectIslandGroupCode(code, psgc10DigitCode),
          psgc10DigitCode,
        };
      }, jsonData);

    case "provinces":
      return R.map((data) => {
        const code = normalizeCode(data);
        const psgc10DigitCode = data.psgc10DigitCode
          ? data.psgc10DigitCode.toString()
          : "";
        const regionCode = R.take(2, code).padEnd(9, "0");
        return {
          code,
          name: titleCase(R.toLower(data.name)),
          regionCode,
          islandGroupCode: selectIslandGroupCode(regionCode, psgc10DigitCode),
          psgc10DigitCode,
        };
      }, jsonData);

    case "districts":
      return R.map((data) => {
        const code = normalizeCode(data);
        const psgc10DigitCode = data.psgc10DigitCode
          ? data.psgc10DigitCode.toString()
          : "";
        const cleaned = R.trim(
          R.last(R.split(",", R.replace(" (Not a Province)", "", data.name)))
        );
        const regionCode = R.take(2, code).padEnd(9, "0");
        return {
          code,
          name: titleCase(R.toLower(cleaned)),
          regionCode,
          islandGroupCode: selectIslandGroupCode(regionCode, psgc10DigitCode),
          psgc10DigitCode,
        };
      }, jsonData);

    case "municipalities":
    case "cities":
      return R.map((data) => {
        const code = normalizeCode(data);
        const psgc10DigitCode = data.psgc10DigitCode
          ? data.psgc10DigitCode.toString()
          : "";
        const regionCode = R.take(2, code).padEnd(9, "0");
        return {
          code,
          name: titleCase(R.toLower(R.replace(/\s\(Capital\)$/, "", data.name))),
          oldName: data.oldName,
          provinceCode: resolveParentCode(code, 4, provincesPSGCCodes),
          districtCode: resolveParentCode(code, 4, districtsPSGCCodes),
          regionCode,
          islandGroupCode: selectIslandGroupCode(regionCode, psgc10DigitCode),
          psgc10DigitCode,
          isCapital: isCapital(data),
        };
      }, jsonData);

    case "cities_municipalities":
      return R.map((data) => {
        const code = normalizeCode(data);
        const psgc10DigitCode = data.psgc10DigitCode
          ? data.psgc10DigitCode.toString()
          : "";
        const regionCode = R.take(2, code).padEnd(9, "0");
        const geoLevel = (data.geographicLevel || "").toString().trim().toLowerCase();
        return {
          code,
          name: titleCase(R.toLower(R.replace(/\s\(Capital\)$/, "", data.name))),
          oldName: data.oldName,
          provinceCode: resolveParentCode(code, 4, provincesPSGCCodes),
          districtCode: resolveParentCode(code, 4, districtsPSGCCodes),
          regionCode,
          islandGroupCode: selectIslandGroupCode(regionCode, psgc10DigitCode),
          psgc10DigitCode,
          isCapital: isCapital(data),
          isCity: geoLevel === "city",
          isMunicipality: geoLevel === "mun",
        };
      }, jsonData);

    case "sub_municipalities":
      return R.map((data) => {
        const code = normalizeCode(data);
        const psgc10DigitCode = data.psgc10DigitCode
          ? data.psgc10DigitCode.toString()
          : "";
        const regionCode = R.take(2, code).padEnd(9, "0");
        const name = titleCase(R.toLower(data.name));

        return {
          code,
          name,
          oldName: data.oldName,
          districtCode: resolveParentCode(code, 4, districtsPSGCCodes),
          provinceCode: resolveParentCode(code, 4, provincesPSGCCodes),
          regionCode,
          islandGroupCode: selectIslandGroupCode(regionCode, psgc10DigitCode),
          psgc10DigitCode,
        };
      }, jsonData);

    case "barangays":
      return R.map((data) => {
        const code = normalizeCode(data);
        const psgc10DigitCode = data.psgc10DigitCode
          ? data.psgc10DigitCode.toString()
          : "";
        const regionCode = R.take(2, code).padEnd(9, "0");
        const districtCode = resolveParentCode(code, 4, districtsPSGCCodes);
        let cityCode = resolveParentCode(code, 6, citiesPSGCCodes);

        if (districtCode === "133900000") {
          cityCode = districtCode;
        }

        return {
          code,
          name: data.name,
          oldName: data.oldName,
          subMunicipalityCode: resolveParentCode(
            code,
            6,
            subMunicipalitiesPSGCCodes
          ),
          cityCode,
          municipalityCode: resolveParentCode(code, 6, municipalitiesPSGCCodes),
          districtCode,
          provinceCode: resolveParentCode(code, 4, provincesPSGCCodes),
          regionCode,
          islandGroupCode: selectIslandGroupCode(regionCode, psgc10DigitCode),
          psgc10DigitCode,
        };
      }, jsonData);

    default:
      return jsonData;
  }
};

const transformPSGCData = (psgcJsonData) => {
  const islandGroups = generateIslandGroupCodeNames(ISLAND_GROUPS);

  const regions = fixJSONData({
    jsonData: filterByGeographicLevel("Reg", psgcJsonData),
    type: "regions",
  });

  const provinces = fixJSONData({
    jsonData: filterByGeographicLevel("Prov", psgcJsonData),
    type: "provinces",
  });
  const provincesPSGCCodes = getCodes(provinces);

  const districts = fixJSONData({
    jsonData: filterByGeographicLevel("Dist", psgcJsonData),
    type: "districts",
  });
  const districtsPSGCCodes = getCodes(districts);

  const municipalities = fixJSONData({
    jsonData: filterByGeographicLevel("Mun", psgcJsonData),
    type: "municipalities",
    provincesPSGCCodes,
    districtsPSGCCodes,
  });
  const municipalitiesPSGCCodes = getCodes(municipalities);

  const subMunicipalities = fixJSONData({
    jsonData: filterByGeographicLevel("SubMun", psgcJsonData),
    type: "sub_municipalities",
    provincesPSGCCodes,
    districtsPSGCCodes,
  });
  const subMunicipalitiesPSGCCodes = getCodes(subMunicipalities);

  const cities = fixJSONData({
    jsonData: filterByGeographicLevel("City", psgcJsonData),
    type: "cities",
    provincesPSGCCodes,
    districtsPSGCCodes,
  });
  const citiesPSGCCodes = getCodes(cities);

  const citiesMunicipalities = fixJSONData({
    jsonData: filterByGeographicLevel(["City", "Mun"], psgcJsonData),
    type: "cities_municipalities",
    provincesPSGCCodes,
    districtsPSGCCodes,
  });

  const barangays = fixJSONData({
    jsonData: filterByGeographicLevel("Bgy", psgcJsonData),
    type: "barangays",
    provincesPSGCCodes,
    districtsPSGCCodes,
    municipalitiesPSGCCodes,
    subMunicipalitiesPSGCCodes,
    citiesPSGCCodes,
  });

  return {
    islandGroups,
    regions,
    provinces,
    districts,
    cities,
    municipalities,
    citiesMunicipalities,
    subMunicipalities,
    barangays,
  };
};

module.exports = {
  ISLAND_GROUPS,
  LUZON_PREFIXES,
  VISAYAS_PREFIXES,
  MINDANAO_PREFIXES,
  generateIslandGroupCodeNames,
  filterByGeographicLevel,
  selectIslandGroupCode,
  splitRegionName,
  resolveParentCode,
  fixJSONData,
  transformPSGCData,
};
