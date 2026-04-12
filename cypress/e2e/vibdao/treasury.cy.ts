/**
 * VibDAO — Treasury page E2E
 *
 * Tests the /vibdao/treasury page: stat cards and transfers table.
 */

describe("VibDAO Treasury", () => {
    beforeEach(() => {
        cy.visitVibDAO("/vibdao/treasury");
    });

    it("shows Treasury Overview heading", () => {
        cy.contains("Treasury Overview").should("be.visible");
    });

    it("renders stat cards for donated, granted, claimed, and transfer count", () => {
        cy.contains("Total Donated").should("be.visible");
        cy.contains("Total Granted").should("be.visible");
        cy.contains("Salary Claimed").should("be.visible");
        cy.contains("Treasury Transfers").should("be.visible");
    });

    it("stat values include DOT symbol", () => {
        cy.contains("Total Donated")
            .parent()
            .find("strong")
            .invoke("text")
            .should("include", "DOT");
    });

    it("shows Recent Transfers section", () => {
        cy.contains("Recent Transfers").should("be.visible");
    });

    it("transfers table has correct columns when data exists", () => {
        cy.get("body").then(($body) => {
            if ($body.text().includes("No treasury transfers yet")) {
                cy.log("No transfers yet — skipping column check");
            } else {
                cy.get("table").within(() => {
                    cy.contains("th", "Type").should("exist");
                    cy.contains("th", "Recipient").should("exist");
                    cy.contains("th", "Amount").should("exist");
                    cy.contains("th", "Block").should("exist");
                    cy.contains("th", "Time").should("exist");
                    cy.contains("th", "Tx").should("exist");
                });
            }
        });
    });

    it("transfer rows show DOT amounts", () => {
        cy.get("body").then(($body) => {
            if ($body.text().includes("No treasury transfers yet")) return;
            cy.get("table tbody tr").first().should("contain", "DOT");
        });
    });
});
