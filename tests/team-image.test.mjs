import { test } from "node:test";
import assert from "node:assert/strict";
import { teamImageUrl } from "../src/lib/team-image.ts";

test("only legacy public team assets switch endpoints", () => {
    const bucket = "mukund-website.firebasestorage.app";
    const root = "https://storage.googleapis.com/" + bucket + "/";
    const photo = root + "team/portrait%20one.jpg";
    const result = "https://firebasestorage.googleapis.com/v0/b/" + bucket + "/o/team%2Fportrait%20one.jpg?alt=media";
    assert.equal(teamImageUrl(photo), result);
    for (const url of [result, root + "career_cvs/test.pdf", root + "team/../private", photo + "?signed=1", "/local.png"]) {
        assert.equal(teamImageUrl(url), url);
    }
});
