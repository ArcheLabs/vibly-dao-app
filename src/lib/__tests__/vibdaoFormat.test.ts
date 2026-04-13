import { describe, expect, it } from "vitest";
import { formatWadTokenAmount } from "../vibdao/format";

describe("formatWadTokenAmount", () => {
    it("formats WAD-scaled token values to per-block token units", () => {
        const monthlySalary = 10n * 10n ** 18n;
        const blocksPerMonth = 21600n;
        const ratePerBlockWad = (monthlySalary * 10n ** 18n) / blocksPerMonth;

        expect(formatWadTokenAmount(ratePerBlockWad)).toBe("0.00046296");
    });

    it("returns zero for empty value", () => {
        expect(formatWadTokenAmount(null)).toBe("0");
    });
});
