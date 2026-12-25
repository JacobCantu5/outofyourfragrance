import { it } from "vitest";
import { checkRealData } from "./realdata.js";
it("women, laptop: no overlaps, nothing off screen, correct side", () => checkRealData("women", "laptop"), 60000);
