import { it } from "vitest";
import { checkRealData } from "./realdata.js";
it("women, wide: no overlaps, nothing off screen, correct side", () => checkRealData("women", "wide"), 60000);
