import { it } from "vitest";
import { checkRealData } from "./realdata.js";
it("men, wide: no overlaps, nothing off screen, correct side", () => checkRealData("men", "wide"), 60000);
