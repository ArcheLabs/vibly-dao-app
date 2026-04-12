/**
 * VibDAO — Proposal creation form E2E
 *
 * Tests form rendering, validation, and proposal type switching.
 * Does NOT submit (would need a connected wallet).
 */

describe("VibDAO Create Proposal", () => {
    beforeEach(() => {
        cy.visitVibDAO("/proposals/create-proposal");
    });

    it("shows the Create Proposal heading", () => {
        cy.contains("Create Proposal").should("be.visible");
    });

    it("renders proposal type selector with all types", () => {
        cy.get("select").should("exist");
        cy.get("select option").should("have.length", 5);
        const types = [
            "Grant Proposal",
            "Add Fellow Proposal",
            "Remove Fellow Proposal",
            "Update Salary Proposal",
            "Update Minimum Donation Proposal",
        ];
        types.forEach((type) => {
            cy.get("select").find(`option`).contains(type).should("exist");
        });
    });

    it("renders title input", () => {
        cy.get('input[placeholder*="Summarize"]').should("exist");
    });

    it("shows markdown body area with Write/Preview toggle", () => {
        cy.get("textarea").should("exist");
        cy.contains("button", "Write").should("exist");
        cy.contains("button", "Preview").should("exist");
    });

    describe("Grant Proposal fields", () => {
        beforeEach(() => {
            cy.get("select").select("GrantProposal");
        });

        it("shows recipient and amount fields", () => {
            cy.contains("Grant Recipient").should("be.visible");
            cy.contains("Grant Amount").should("be.visible");
        });

        it("does NOT show fellow-only fields", () => {
            cy.contains("Fellow Member Address").should("not.exist");
            cy.contains("Monthly Salary").should("not.exist");
        });
    });

    describe("Add Fellow Proposal fields", () => {
        beforeEach(() => {
            cy.get("select").select("AddFellowProposal");
        });

        it("shows member address and salary fields", () => {
            cy.contains("Fellow Member Address").should("be.visible");
            cy.contains("Monthly Salary").should("be.visible");
        });

        it("does NOT show grant-only fields", () => {
            cy.contains("Grant Recipient").should("not.exist");
            cy.contains("Grant Amount").should("not.exist");
        });
    });

    describe("Remove Fellow Proposal fields", () => {
        beforeEach(() => {
            cy.get("select").select("RemoveFellowProposal");
        });

        it("shows member address only", () => {
            cy.contains("Fellow Member Address").should("be.visible");
            cy.contains("Monthly Salary").should("not.exist");
            cy.contains("Grant Recipient").should("not.exist");
        });
    });

    describe("Update Salary Proposal fields", () => {
        beforeEach(() => {
            cy.get("select").select("UpdateSalaryProposal");
        });

        it("shows member and salary fields", () => {
            cy.contains("Fellow Member Address").should("be.visible");
            cy.contains("Monthly Salary").should("be.visible");
        });
    });

    describe("Update Minimum Donation Proposal fields", () => {
        beforeEach(() => {
            cy.get("select").select("UpdateMinimumDonationProposal");
        });

        it("shows minimum donation field", () => {
            cy.contains("Minimum Donation").should("be.visible");
        });

        it("hides other conditional fields", () => {
            cy.contains("Fellow Member Address").should("not.exist");
            cy.contains("Grant Recipient").should("not.exist");
            cy.contains("Monthly Salary").should("not.exist");
            cy.contains("Grant Amount").should("not.exist");
        });
    });

    describe("Validation", () => {
        it("shows validation error when title is empty", () => {
            cy.get('input[placeholder*="Summarize"]').clear();
            cy.contains("Title is required").should("be.visible");
        });
    });

    describe("Markdown preview", () => {
        it("clicking Preview shows rendered markdown", () => {
            cy.get("textarea").type("## Hello\n\nTest body");
            cy.contains("button", "Preview").click();
            cy.contains("Hello").should("be.visible");
        });

        it("clicking Write returns to edit mode", () => {
            cy.contains("button", "Preview").click();
            cy.contains("button", "Write").click();
            cy.get("textarea").should("be.visible");
        });
    });
});
