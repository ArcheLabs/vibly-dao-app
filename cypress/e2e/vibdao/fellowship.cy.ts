/**
 * VibDAO — Fellowship page E2E
 *
 * Tests the /fellowship page: stats cards, fellows table, salary claims,
 * and treasury transfers sections.
 */

describe("VibDAO Fellowship", () => {
    beforeEach(() => {
        cy.visitVibDAO("/fellowship");
    });

    it("shows page header", () => {
        cy.contains("Fellowship").should("be.visible");
    });

    it("renders 3 summary stat cards", () => {
        cy.contains("Active Fellows").should("be.visible");
        cy.contains("Monthly Payroll").should("be.visible");
        cy.contains("Claimable Now").should("be.visible");
    });

    it("Active Fellows shows a number", () => {
        cy.contains("Active Fellows")
            .closest("div")
            .find("div")
            .filter(":contains('0'), :contains('1'), :contains('2'), :contains('3')")
            .should("exist");
    });

    it("shows Fellows table with expected columns", () => {
        cy.contains("h2", "Fellows").should("be.visible");
        cy.get("table")
            .first()
            .within(() => {
                cy.contains("th", "Member").should("exist");
                cy.contains("th", "Status").should("exist");
                cy.contains("th", "Monthly Salary").should("exist");
                cy.contains("th", "Claimable").should("exist");
            });
    });

    it("shows Salary Claims section", () => {
        cy.contains("Salary Claims").should("be.visible");
        cy.get("body").then(($body) => {
            // If there are claims, verify table structure
            if ($body.find("table").length >= 2) {
                cy.get("table")
                    .eq(1)
                    .within(() => {
                        cy.contains("th", "Member").should("exist");
                        cy.contains("th", "Amount").should("exist");
                    });
            }
        });
    });

    it("shows Treasury Transfers section", () => {
        cy.contains("Treasury Transfers").should("be.visible");
    });
});
