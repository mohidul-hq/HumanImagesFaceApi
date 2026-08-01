const randomProfilesApiKey =
  process.env.RANDOM_PROFILES_API_KEY || "rp_f3c3408eb5a6479c84628d1004d3c728";

function toPositiveInt(value, fallback) {
  const parsed = Number.parseInt(String(value), 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

function extractImageUrl(profile) {
  return (
    profile?.imageUrl ||
    profile?.image ||
    profile?.avatar ||
    profile?.picture ||
    profile?.photo ||
    null
  );
}

function extractFaceMetadata(profile) {
  return [
    profile?.pose,
    profile?.facePose,
    profile?.orientation,
    profile?.imageType,
    profile?.photoType,
    profile?.size,
    profile?.imageSize,
    profile?.category
  ]
    .filter(Boolean)
    .map((value) => String(value).toLowerCase());
}

function matchesFaceFilters(profile, filters) {
  if (!filters.frontFacing && !filters.passportSize) {
    return true;
  }

  const metadata = extractFaceMetadata(profile);

  if (filters.frontFacing) {
    const frontFacingMatches = metadata.some((value) =>
      ["front", "front-facing", "front facing", "facing front", "face front", "frontal"].some((needle) =>
        value.includes(needle)
      )
    );

    if (!frontFacingMatches) {
      return false;
    }
  }

  if (filters.passportSize) {
    const passportMatches = metadata.some((value) =>
      ["passport", "passport-size", "passport size", "id", "id-photo", "id photo"].some((needle) =>
        value.includes(needle)
      )
    );

    if (!passportMatches) {
      return false;
    }
  }

  return true;
}

function parseFilters(query = {}) {
  return {
    count: 1,
    gender: typeof query.gender === "string" && query.gender.trim() ? query.gender.trim() : undefined,
    country: typeof query.country === "string" && query.country.trim() ? query.country.trim() : undefined,
    frontFacing:
      query.frontFacing === "true" ||
      query.frontFacing === "1" ||
      query.face === "front-facing" ||
      query.face === "front facing",
    passportSize:
      query.passportSize === "true" ||
      query.passportSize === "1" ||
      query.face === "passport-size" ||
      query.face === "passport size"
  };
}

async function fetchRandomProfiles(query = {}) {
  const filters = parseFilters(query);
  const params = { count: filters.count };

  if (filters.gender) {
    params.gender = filters.gender;
  }

  if (filters.country) {
    params.country = filters.country;
  }

  if (filters.frontFacing) {
    params.pose = "front-facing";
  }

  if (filters.passportSize) {
    params.photoType = "passport-size";
  }

  const response = await fetch("https://random-profiles.com/v1/profiles?" + new URLSearchParams(params), {
    headers: {
      "X-API-Key": randomProfilesApiKey
    }
  });

  if (!response.ok) {
    const errorBody = await response.json().catch(() => null);
    const error = new Error("Failed to fetch random profiles");
    error.status = response.status;
    error.detail = errorBody;
    throw error;
  }

  const data = await response.json();
  const profiles = Array.isArray(data) ? data : data?.profiles ?? [];

  const profilesWithImages = profiles
    .map((profile) => ({
      ...profile,
      imageUrl: extractImageUrl(profile)
    }))
    .filter((profile) => Boolean(profile.imageUrl))
    .filter((profile) => matchesFaceFilters(profile, filters));

  return {
    filters: params,
    count: profilesWithImages.length,
    images: profilesWithImages.map((profile) => profile.imageUrl),
    profiles: profilesWithImages,
    faceFilters: {
      frontFacing: filters.frontFacing,
      passportSize: filters.passportSize
    }
  };
}

export { fetchRandomProfiles, toPositiveInt };