/**
 * VibDAO — Shell navigation E2E
 *
 * Verifies that all sidebar links in the Shell layout render the correct pages.
 * Requires: app running at localhost:3000 with a seeded + indexed local chain.
 */

describe("VibDAO Navigation", () => {
    it("sidebar contains all expected links", () => {
        cy.visitVibDAO("/vibdao");
        const expectedLabels = [
            "Dashboard",
            "Proposals",
            "Delegates",
            "Donate",
            "Fellows",
            "Claim",
            "Treasury",
            "Create",
        ];
        expectedLabels.forEach((label) => {
            cy.get("nav a").contains(label).should("exist");
        });
    });

    it("Dashboard link loads /vibdao", () => {
        cy.visitVibDAO("/vibdao");
        cy.contains("h2", "DAO Dashboard").should("be.visible");
    });

    it("Proposals link loads proposals list", () => {
        cy.visitVibDAO("/vibdao");
        cy.get("nav a").contains("Proposals").click();
        cy.url().should("include", "/vibdao/proposals");
        cy.contains("h2", "Proposals").should("be.visible");
    });

    it("Donate link loads /donate page", () => {
        cy.visitVibDAO("/vibdao");
        cy.get("nav a").contains("Donate").click();
        cy.url().should("include", "/donate");
        cy.contains("Donate").should("be.visible");
    });

    it("Fellows link loads /fellowship page", () => {
        cy.visitVibDAO("/vibdao");
        cy.get("nav a").contains("Fellows").click();
        cy.url().should("include", "/fellowship");
        cy.contains("Fellowship").should("be.visible");
    });

    it("Claim link loads /claim page", () => {
        cy.visitVibDAO("/vibdao");
        cy.get("nav a").contains("Claim").click();
        cy.url().should("include", "/claim");
        cy.contains("Claim").should("be.visible");
    });

    it("Treasury link loads /vibdao/treasury", () => {
        cy.visitVibDAO("/vibdao");
        cy.get("nav a").contains("Treasury").click();
        cy.url().should("include", "/vibdao/treasury");
        cy.contains("Treasury Overview").should("be.visible");
    });

    it("Create link loads proposal create page", () => {
        cy.visitVibDAO("/vibdao");
        cy.get("nav a").contains("Create").click();
        cy.url().should("include", "/proposals/create-proposal");
        cy.contains("Create Proposal").should("be.visible");
    });
});
