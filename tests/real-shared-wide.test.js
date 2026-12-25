import { it } from "vitest";
import { checkRealData } from "./realdata.js";
it("shared, wide: no overlaps, nothing off screen, correct side", () => checkRealData("shared", "wide"), 60000);
