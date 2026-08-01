import { fetchRandomProfiles } from "../lib/randomProfiles.js";

export default async function handler(req, res) {
  if (req.method !== "GET") {
    res.setHeader("Allow", ["GET"]);
    res.status(405).json({ message: "Method not allowed" });
    return;
  }

  try {
    const result = await fetchRandomProfiles(req.query);
    res.status(200).json(result);
  } catch (error) {
    res.status(error.status || 500).json({
      message: error.message || "Failed to fetch random profiles",
      detail: error.detail || null
    });
  }
}