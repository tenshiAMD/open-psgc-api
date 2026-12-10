const fs = require("fs");
const path = require("path");
const R = require("ramda");

const defaultWriteJson = (filePath, content) => {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, JSON.stringify(content));
};

const writeEndpointPair = (basePath, content, writeFn = defaultWriteJson) => {
  writeFn(`${basePath}/index.html`, content);
  writeFn(`${basePath}.json`, content);
};

const writeEntityEndpoints = ({
  baseDir,
  entities,
  nestedCollections = [],
  writeFn = defaultWriteJson,
}) => {
  writeEndpointPair(baseDir, entities, writeFn);

  entities.forEach((entity) => {
    const entityBase = `${baseDir}/${entity.code}`;
    writeEndpointPair(entityBase, entity, writeFn);

    nestedCollections.forEach(({ slug, items, predicate }) => {
      const filtered = R.filter((item) => predicate(item, entity), items);
      writeEndpointPair(`${entityBase}/${slug}`, filtered, writeFn);
    });
  });
};

const writeAllPSGCEndpoints = (
  datasets,
  outputRoot = "public",
  writeFn = defaultWriteJson,
  { cleanOutput = false } = {}
) => {
  if (cleanOutput && writeFn === defaultWriteJson) {
    fs.rmSync(outputRoot, { recursive: true, force: true });
  }

  const {
    islandGroups,
    regions,
    provinces,
    districts,
    cities,
    municipalities,
    citiesMunicipalities,
    subMunicipalities,
    barangays,
  } = datasets;

  // 1. Island Groups
  writeEntityEndpoints({
    baseDir: `${outputRoot}/island_groups`,
    entities: islandGroups,
    nestedCollections: [
      { slug: "regions", items: regions, predicate: (r, ig) => r.islandGroupCode === ig.code },
      { slug: "provinces", items: provinces, predicate: (p, ig) => p.islandGroupCode === ig.code },
      { slug: "districts", items: districts, predicate: (d, ig) => d.islandGroupCode === ig.code },
      { slug: "cities", items: cities, predicate: (c, ig) => c.islandGroupCode === ig.code },
      { slug: "municipalities", items: municipalities, predicate: (m, ig) => m.islandGroupCode === ig.code },
      { slug: "cities_municipalities", items: citiesMunicipalities, predicate: (cm, ig) => cm.islandGroupCode === ig.code },
      { slug: "sub_municipalities", items: subMunicipalities, predicate: (sm, ig) => sm.islandGroupCode === ig.code },
      { slug: "barangays", items: barangays, predicate: (b, ig) => b.islandGroupCode === ig.code },
    ],
    writeFn,
  });

  // 2. Regions
  writeEntityEndpoints({
    baseDir: `${outputRoot}/regions`,
    entities: regions,
    nestedCollections: [
      { slug: "provinces", items: provinces, predicate: (p, reg) => p.regionCode === reg.code },
      { slug: "districts", items: districts, predicate: (d, reg) => d.regionCode === reg.code },
      { slug: "cities", items: cities, predicate: (c, reg) => c.regionCode === reg.code },
      { slug: "municipalities", items: municipalities, predicate: (m, reg) => m.regionCode === reg.code },
      { slug: "cities_municipalities", items: citiesMunicipalities, predicate: (cm, reg) => cm.regionCode === reg.code },
      { slug: "sub_municipalities", items: subMunicipalities, predicate: (sm, reg) => sm.regionCode === reg.code },
      { slug: "barangays", items: barangays, predicate: (b, reg) => b.regionCode === reg.code },
    ],
    writeFn,
  });

  // 3. Provinces (Districts excluded as districts belong to regions, not provinces)
  writeEntityEndpoints({
    baseDir: `${outputRoot}/provinces`,
    entities: provinces,
    nestedCollections: [
      { slug: "cities", items: cities, predicate: (c, prov) => c.provinceCode === prov.code },
      { slug: "municipalities", items: municipalities, predicate: (m, prov) => m.provinceCode === prov.code },
      { slug: "cities_municipalities", items: citiesMunicipalities, predicate: (cm, prov) => cm.provinceCode === prov.code },
      { slug: "sub_municipalities", items: subMunicipalities, predicate: (sm, prov) => sm.provinceCode === prov.code },
      { slug: "barangays", items: barangays, predicate: (b, prov) => b.provinceCode === prov.code },
    ],
    writeFn,
  });

  // 4. Districts
  writeEntityEndpoints({
    baseDir: `${outputRoot}/districts`,
    entities: districts,
    nestedCollections: [
      { slug: "cities", items: cities, predicate: (c, dist) => c.districtCode === dist.code },
      { slug: "municipalities", items: municipalities, predicate: (m, dist) => m.districtCode === dist.code },
      { slug: "cities_municipalities", items: citiesMunicipalities, predicate: (cm, dist) => cm.districtCode === dist.code },
      { slug: "sub_municipalities", items: subMunicipalities, predicate: (sm, dist) => sm.districtCode === dist.code },
      { slug: "barangays", items: barangays, predicate: (b, dist) => b.districtCode === dist.code },
    ],
    writeFn,
  });

  // 5. Cities
  writeEntityEndpoints({
    baseDir: `${outputRoot}/cities`,
    entities: cities,
    nestedCollections: [
      { slug: "barangays", items: barangays, predicate: (b, city) => b.cityCode === city.code },
    ],
    writeFn,
  });

  // 6. Municipalities
  writeEntityEndpoints({
    baseDir: `${outputRoot}/municipalities`,
    entities: municipalities,
    nestedCollections: [
      { slug: "barangays", items: barangays, predicate: (b, mun) => b.municipalityCode === mun.code },
    ],
    writeFn,
  });

  // 7. Cities & Municipalities (both underscore and hyphenated paths)
  const cmNestedCollections = [
    {
      slug: "barangays",
      items: barangays,
      predicate: (b, cm) => b.cityCode === cm.code || b.municipalityCode === cm.code,
    },
  ];

  writeEntityEndpoints({
    baseDir: `${outputRoot}/cities_municipalities`,
    entities: citiesMunicipalities,
    nestedCollections: cmNestedCollections,
    writeFn,
  });

  writeEntityEndpoints({
    baseDir: `${outputRoot}/cities-municipalities`,
    entities: citiesMunicipalities,
    nestedCollections: cmNestedCollections,
    writeFn,
  });

  // 8. Sub-Municipalities
  writeEntityEndpoints({
    baseDir: `${outputRoot}/sub_municipalities`,
    entities: subMunicipalities,
    nestedCollections: [
      { slug: "barangays", items: barangays, predicate: (b, sm) => b.subMunicipalityCode === sm.code },
    ],
    writeFn,
  });

  // 9. Barangays
  writeEntityEndpoints({
    baseDir: `${outputRoot}/barangays`,
    entities: barangays,
    writeFn,
  });
};

module.exports = {
  defaultWriteJson,
  writeEndpointPair,
  writeEntityEndpoints,
  writeAllPSGCEndpoints,
};
