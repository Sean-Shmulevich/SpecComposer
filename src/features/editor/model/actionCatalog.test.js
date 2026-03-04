import { describe, expect, it } from "vitest";
import { PREDEFINED_AI_ACTIONS, getAllowedScopesForAction } from "./actionCatalog";
describe("actionCatalog", () => {
    it("ships all predefined V1 actions", () => {
        expect(PREDEFINED_AI_ACTIONS.map((action) => action.id)).toEqual([
            "gap-hunter",
            "ambiguity-destroyer",
            "consistency-check",
            "scenario-expander",
            "stakeholder-review",
            "spell-style-correction",
        ]);
    });
    it("enforces allowed scopes per predefined action", () => {
        const byId = Object.fromEntries(PREDEFINED_AI_ACTIONS.map((action) => [action.id, action]));
        expect(getAllowedScopesForAction(byId["gap-hunter"])).toEqual(["block", "document"]);
        expect(getAllowedScopesForAction(byId["ambiguity-destroyer"])).toEqual(["block"]);
        expect(getAllowedScopesForAction(byId["consistency-check"])).toEqual(["block", "document"]);
        expect(getAllowedScopesForAction(byId["scenario-expander"])).toEqual(["block"]);
        expect(getAllowedScopesForAction(byId["stakeholder-review"])).toEqual(["document"]);
        expect(getAllowedScopesForAction(byId["spell-style-correction"])).toEqual(["block"]);
    });
});
