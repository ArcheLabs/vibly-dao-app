/**
 * VibDAO — Donate page E2E
 *
 * Tests the /donate page: form rendering, validation, donation history table,
 * faucet card (localhost only), and donation policy sidebar.
 */

describe("VibDAO Donate", () => {
    beforeEach(() => {
        cy.visitVibDAO("/donate");
    });

    it("shows page header and description", () => {
        cy.contains("Donate").should("be.visible");
        cy.contains("treasury").should("exist");
        cy.contains("VIB voting power").should("exist");
    });

    it("renders the donate form with amount input", () => {
        cy.contains("h3", /Donate (DOT|PAS)/i).should("be.visible");
        cy.get('input[type="number"]').should("exist");
    });

    it("shows expected VIB preview", () => {
        cy.contains("Expected VIB").should("be.visible");
    });

    it("has a submit button (Connect Wallet when not connected)", () => {
        // Without a connected wallet, button says "Connect Wallet"
        cy.get("button")
            .filter(":visible")
            .then(($buttons) => {
                const texts = $buttons
                    .map((_, el) => el.textContent?.trim())
                    .get()
                    .join(" ");
                expect(texts).to.match(
                    /Connect Wallet|Approve \+ Donate|Donate DOT|Donate PAS|Switch Network/i
                );
            });
    });

    it("shows minimum donation validation when amount is 0", () => {
        cy.get('input[type="number"]').clear().type("0");
        cy.contains("Minimum donation").should("be.visible");
    });

    it("shows Donation Policy sidebar", () => {
        cy.contains("Donation Policy").should("be.visible");
        cy.contains("Minimum donation").should("be.visible");
    });

    it("shows Faucet card when using ERC-20 DOT (local)", () => {
        // FaucetCard only shows for non-native (ERC-20) donation asset
        cy.get("body").then(($body) => {
            if ($body.text().includes("Faucet") || $body.text().includes("faucet")) {
                cy.contains(/Mint.*DOT|Get test DOT|Faucet/i).should("be.visible");
            } else {
                cy.log("Native donation asset — Faucet card not shown");
            }
        });
    });

    it("renders donation history table", () => {
        cy.contains("Recent Donation History").should("be.visible");
        // Table header columns
        cy.get("table").within(() => {
            cy.contains("th", "Donor").should("exist");
            cy.contains("th", "Beneficiary").should("exist");
            cy.contains("th", "Amount").should("exist");
            cy.contains("th", "VIB").should("exist");
            cy.contains("th", "Block").should("exist");
        });
    });

    it("shows donation rows when chain is seeded", () => {
        cy.get("table tbody tr").should("have.length.gte", 1);
    });
});
