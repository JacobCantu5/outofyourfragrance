import { it } from "vitest";
import { checkRealData } from "./realdata.js";
it("shared, laptop: no overlaps, nothing off screen, correct side", () => checkRealData("shared", "laptop"), 60000);
