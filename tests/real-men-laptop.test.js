import { it } from "vitest";
import { checkRealData } from "./realdata.js";
it("men, laptop: no overlaps, nothing off screen, correct side", () => checkRealData("men", "laptop"), 60000);
