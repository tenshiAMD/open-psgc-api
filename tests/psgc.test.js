const fs = require("fs");
const path = require("path");
const {
  selectIslandGroupCode,
  splitRegionName,
  resolveParentCode,
  filterByGeographicLevel,
  fixJSONData,
  transformPSGCData,
} = require("../src/psgcTransformer");
const {
  defaultWriteJson,
  writeAllPSGCEndpoints,
} = require("../src/psgcWriter");

describe("PSGC Transformer", () => {
  describe("selectIslandGroupCode", () => {
    test("resolves island groups by 2-digit prefix", () => {
      expect(selectIslandGroupCode("010000000")).toBe("luzon");
      expect(selectIslandGroupCode("133900000")).toBe("luzon");
      expect(selectIslandGroupCode("070000000")).toBe("visayas");
      expect(selectIslandGroupCode("180000000")).toBe("visayas");
      expect(selectIslandGroupCode("110000000")).toBe("mindanao");
      expect(selectIslandGroupCode("190000000")).toBe("mindanao");
      expect(selectIslandGroupCode("990000000")).toBeUndefined();
      expect(selectIslandGroupCode(null)).toBeUndefined();
    });

    test("falls back to psgc10DigitCode when 9-digit code is missing", () => {
      expect(selectIslandGroupCode(undefined, "0102800000")).toBe("luzon");
      expect(selectIslandGroupCode("", "0702200000")).toBe("visayas");
      expect(selectIslandGroupCode(null, "1102400000")).toBe("mindanao");
      expect(selectIslandGroupCode(undefined, undefined)).toBeUndefined();
    });
  });

  describe("filterByGeographicLevel", () => {
    test("matches geographic levels regardless of casing or trailing whitespace", () => {
      const messyData = [
        { code: "010000000", geographicLevel: "Reg " },
        { code: "012800000", geographicLevel: " PROV" },
        { code: "012812000", geographicLevel: "city" },
        { code: "012801000", geographicLevel: " MUN " },
        { code: "012812001", geographicLevel: "bgy" },
      ];

      expect(filterByGeographicLevel("Reg", messyData)).toHaveLength(1);
      expect(filterByGeographicLevel("Prov", messyData)).toHaveLength(1);
      expect(filterByGeographicLevel(["City", "Mun"], messyData)).toHaveLength(2);
      expect(filterByGeographicLevel("Bgy", messyData)).toHaveLength(1);
    });
  });

  describe("splitRegionName", () => {
    test("handles standard enclosed region names and MIMAROPA edge case", () => {
      expect(splitRegionName("Region I (Ilocos Region)")).toEqual([
        "Ilocos Region",
        "Region I",
      ]);
      expect(splitRegionName("National Capital Region (NCR)")).toEqual([
        "NCR",
        "National Capital Region",
      ]);
      expect(splitRegionName("MIMAROPA Region")).toEqual([
        "MIMAROPA Region",
        "MIMAROPA Region",
      ]);
    });
  });

  describe("resolveParentCode", () => {
    test("returns padded parent code when present in validCodes, otherwise false", () => {
      expect(resolveParentCode("012801000", 4, ["012800000"])).toBe("012800000");
      // Independent / HUC cities do not belong to a province
      expect(resolveParentCode("072230000", 4, ["072200000"])).toBe("072200000");
      expect(resolveParentCode("072230000", 4, [])).toBe("");
    });
  });

  describe("fixJSONData edge cases", () => {
    test("transforms provinces with title-cased names and derived regionCode", () => {
      const provinces = fixJSONData({
        jsonData: [
          {
            code: "012800000",
            name: "ILOCOS NORTE",
            psgc10DigitCode: "0102800000",
          },
        ],
        type: "provinces",
      });

      expect(provinces).toEqual([
        {
          code: "012800000",
          name: "Ilocos Norte",
          regionCode: "010000000",
          islandGroupCode: "luzon",
          psgc10DigitCode: "0102800000",
        },
      ]);
    });

    test("strips '(Not a Province)' and extracts district name for districts", () => {
      const districts = fixJSONData({
        jsonData: [
          {
            code: "133900000",
            name: "NCR, City of Manila, First District (Not a Province)",
            psgc10DigitCode: "1380600000",
          },
        ],
        type: "districts",
      });

      expect(districts).toEqual([
        {
          code: "133900000",
          name: "First District",
          regionCode: "130000000",
          islandGroupCode: "luzon",
          psgc10DigitCode: "1380600000",
        },
      ]);
    });

    test("strips '(Capital)' suffix, sets isCapital flag, and handles independent cities", () => {
      const citiesAndMuns = fixJSONData({
        jsonData: [
          {
            code: "012812000",
            name: "CITY OF LAOAG (Capital)",
            oldName: "",
            geographicLevel: "City",
            psgc10DigitCode: "0102812000",
          },
          {
            code: "137404000",
            name: "QUEZON CITY",
            oldName: "",
            geographicLevel: "City",
            psgc10DigitCode: "1381300000",
          },
          {
            code: "012801000",
            name: "ADAMS",
            oldName: "",
            geographicLevel: "Mun",
            psgc10DigitCode: "0102801000",
          },
        ],
        type: "cities_municipalities",
        provincesPSGCCodes: ["012800000"],
        districtsPSGCCodes: ["137400000"],
      });

      // Capital city inside a province
      expect(citiesAndMuns[0]).toMatchObject({
        code: "012812000",
        name: "City of Laoag",
        isCapital: true,
        isCity: true,
        isMunicipality: false,
        provinceCode: "012800000",
        districtCode: "",
        regionCode: "010000000",
        islandGroupCode: "luzon",
      });

      // NCR city under a district with no parent province
      expect(citiesAndMuns[1]).toMatchObject({
        code: "137404000",
        name: "Quezon City",
        isCapital: false,
        isCity: true,
        isMunicipality: false,
        provinceCode: "",
        districtCode: "137400000",
        regionCode: "130000000",
        islandGroupCode: "luzon",
      });

      // Municipality inside a province
      expect(citiesAndMuns[2]).toMatchObject({
        code: "012801000",
        name: "Adams",
        isCapital: false,
        isCity: false,
        isMunicipality: true,
        provinceCode: "012800000",
        districtCode: "",
      });
    });

    test("checks status first then name for validating isCapital", () => {
      const citiesAndMuns = fixJSONData({
        jsonData: [
          {
            code: "012812000",
            name: "CITY OF LAOAG (Capital)",
            oldName: "",
            geographicLevel: "City",
            psgc10DigitCode: "0102812000"
          },
          {
            code: "012812000",
            name: "CITY OF LAOAG",
            oldName: "",
            geographicLevel: "City",
            psgc10DigitCode: "0102812000",
            status: "Capital"
          },
          {
            code: "137404000",
            name: "QUEZON CITY",
            oldName: "",
            geographicLevel: "City",
            psgc10DigitCode: "1381300000",
            status: "Pob."
          },
          {
            code: "137404000",
            name: "QUEZON CITY",
            oldName: "",
            geographicLevel: "City",
            psgc10DigitCode: "1381300000"
          }
        ],
        type: "cities_municipalities",
        provincesPSGCCodes: ["012800000"],
        districtsPSGCCodes: ["137400000"],
      });

      expect(citiesAndMuns[0].isCapital).toEqual(true);
      expect(citiesAndMuns[1].isCapital).toEqual(true);
      expect(citiesAndMuns[2].isCapital).toEqual(false);
      expect(citiesAndMuns[3].isCapital).toEqual(false);
    });

    test("applies Manila district cityCode fix and populates islandGroupCode on barangays", () => {
      const barangays = fixJSONData({
        jsonData: [
          {
            code: "133901001",
            name: "Barangay 1",
            psgc10DigitCode: "1380601001",
          },
        ],
        type: "barangays",
        districtsPSGCCodes: ["133900000"],
      });
      expect(barangays[0].cityCode).toBe("133900000");
      expect(barangays[0].islandGroupCode).toBe("luzon");
    });

    test("preserves islandGroupCode when records only have 10-digit codes", () => {
      const regions = fixJSONData({
        jsonData: [
          {
            name: "Region VII (Central Visayas)",
            psgc10DigitCode: "0700000000",
          },
        ],
        type: "regions",
      });

      expect(regions[0].islandGroupCode).toBe("visayas");
    });
  });
});

describe("PSGC Writer", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  test("defaultWriteJson creates parent directories recursively before writing serialized JSON", () => {
    const mkdirSpy = jest.spyOn(fs, "mkdirSync").mockImplementation(() => undefined);
    const writeSpy = jest.spyOn(fs, "writeFileSync").mockImplementation(() => undefined);

    const targetPath = path.join("public", "regions", "130000000", "index.html");
    const payload = { code: "130000000", name: "NCR" };

    defaultWriteJson(targetPath, payload);

    expect(mkdirSpy).toHaveBeenCalledWith(
      path.join("public", "regions", "130000000"),
      { recursive: true }
    );
    expect(writeSpy).toHaveBeenCalledWith(targetPath, JSON.stringify(payload));
  });

  test("writes expected JSON and index.html pairs including both underscore and hyphenated cities-municipalities routes", () => {
    const mockData = [
      {
        code: "010000000",
        name: "Region I (Ilocos Region)",
        geographicLevel: "Reg ",
        psgc10DigitCode: "0100000000",
      },
      {
        code: "012800000",
        name: "ILOCOS NORTE",
        geographicLevel: "PROV",
        psgc10DigitCode: "0102800000",
      },
      {
        code: "012812000",
        name: "CITY OF LAOAG (Capital)",
        geographicLevel: "City",
        psgc10DigitCode: "0102812000",
      },
      {
        code: "012812001",
        name: "Brgy. No. 1, San Lorenzo",
        geographicLevel: "bgy",
        psgc10DigitCode: "0102812001",
      },
    ];

    const datasets = transformPSGCData(mockData);
    const writtenFiles = {};
    const mockWriteFn = (filePath, content) => {
      writtenFiles[filePath] = content;
    };

    writeAllPSGCEndpoints(datasets, "public", mockWriteFn);

    expect(writtenFiles["public/regions.json"]).toHaveLength(1);
    expect(writtenFiles["public/regions.json"][0].islandGroupCode).toBe("luzon");
    expect(writtenFiles["public/provinces.json"][0].islandGroupCode).toBe("luzon");
    expect(writtenFiles["public/barangays.json"][0].islandGroupCode).toBe("luzon");

    expect(writtenFiles["public/provinces/012800000/cities.json"]).toHaveLength(1);
    expect(writtenFiles["public/cities/012812000/barangays.json"]).toHaveLength(1);

    // Verify both underscore and hyphenated routes are written with islandGroupCode
    expect(writtenFiles["public/cities_municipalities.json"][0].islandGroupCode).toBe("luzon");
    expect(writtenFiles["public/cities-municipalities.json"][0].islandGroupCode).toBe("luzon");
    expect(writtenFiles["public/cities_municipalities/012812000/barangays.json"]).toHaveLength(1);
    expect(writtenFiles["public/cities-municipalities/012812000/barangays.json"]).toHaveLength(1);

    expect(writtenFiles["public/island_groups/luzon/barangays/index.html"]).toHaveLength(1);
    // Ensure the old province-districts bug is gone
    expect(writtenFiles["public/provinces/012800000/districts.json"]).toBeUndefined();
  });
});