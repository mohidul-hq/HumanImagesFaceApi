import express from "express";
import axios from "axios";

const app = express();
const port = process.env.PORT || 3000;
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
  const rawValue = [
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

  return rawValue;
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

app.get("/api/random-profile-image", async (req, res) => {
  try {
    const count = 1;

    const params = { count };

    if (typeof req.query.gender === "string" && req.query.gender.trim()) {
      params.gender = req.query.gender.trim();
    }

    if (typeof req.query.country === "string" && req.query.country.trim()) {
      params.country = req.query.country.trim();
    }

    const filters = {
      frontFacing:
        req.query.frontFacing === "true" ||
        req.query.frontFacing === "1" ||
        req.query.face === "front-facing" ||
        req.query.face === "front facing",
      passportSize:
        req.query.passportSize === "true" ||
        req.query.passportSize === "1" ||
        req.query.face === "passport-size" ||
        req.query.face === "passport size"
    };

    if (filters.frontFacing) {
      params.pose = "front-facing";
    }

    if (filters.passportSize) {
      params.photoType = "passport-size";
    }

    const response = await axios.get("https://random-profiles.com/v1/profiles", {
      params,
      headers: {
        "X-API-Key": randomProfilesApiKey
      }
    });

    const profiles = Array.isArray(response.data)
      ? response.data
      : response.data?.profiles ?? [];

    const profilesWithImages = profiles
      .map((profile) => ({
        ...profile,
        imageUrl: extractImageUrl(profile)
      }))
      .filter((profile) => Boolean(profile.imageUrl))
      .filter((profile) => matchesFaceFilters(profile, filters));

    res.json({
      filters: params,
      count: profilesWithImages.length,
      images: profilesWithImages.map((profile) => profile.imageUrl),
      profiles: profilesWithImages,
      faceFilters: filters
    });
  } catch (error) {
    const status = error?.response?.status || 500;

    res.status(status).json({
      message: "Failed to fetch random profiles",
      detail: error?.response?.data || error.message
    });
  }
});

app.get("/health", (_req, res) => {
  res.json({ ok: true });
});

app.listen(port, () => {
  console.log(`Server running on port ${port}`);
});