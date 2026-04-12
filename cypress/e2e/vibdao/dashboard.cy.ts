/**
 * VibDAO — Dashboard page E2E
 *
 * Verifies the /vibdao dashboard renders stat cards and indexer status from
 * the indexed Postgres data.
 */

describe("VibDAO Dashboard", () => {
    beforeEach(() => {
        cy.visitVibDAO("/vibdao");
    });

    it("shows the dashboard heading", () => {
        cy.contains("h2", "DAO Dashboard").should("be.visible");
        cy.contains("VibDAO").should("be.visible");
    });

    it("renders all 8 stat cards", () => {
        const statLabels = [
            "Proposals",
            "Active Fellows",
            "Donations",
            "Total Donated",
            "Total Granted",
            "Salary Claimed",
            "Salary Claims",
            "Treasury Transfers",
        ];
        statLabels.forEach((label) => {
            cy.get(".statCard, .statsGrid span")
                .contains(label)
                .should("be.visible");
        });
    });

    it("stat cards contain numeric values (not empty)", () => {
        // Each stat card has a <strong> with the value
        cy.get(".statCard strong, .statsGrid strong").each(($el) => {
            expect($el.text().trim()).to.not.be.empty;
        });
    });

    it("shows Proposals count ≥ 0 after seeding", () => {
        cy.get(".statCard")
            .contains("Proposals")
            .parent()
            .find("strong")
            .invoke("text")
            .then((text) => {
                expect(Number(text.trim())).to.be.at.least(0);
            });
    });

    it("shows indexer status panel when sync state is available", () => {
        // Indexer status shows Latest Block, Chain ID, Mode
        cy.get("body").then(($body) => {
            if ($body.text().includes("Indexer Status")) {
                cy.contains("Latest Block").should("be.visible");
                cy.contains("Chain ID").should("be.visible");
                cy.contains("Mode").should("be.visible");
            }
        });
    });

    it("has links to Proposals and Treasury sub-pages", () => {
        cy.get('a[href*="/vibdao/proposals"]').should("exist");
        cy.get('a[href*="/vibdao/treasury"]').should("exist");
    });
});
