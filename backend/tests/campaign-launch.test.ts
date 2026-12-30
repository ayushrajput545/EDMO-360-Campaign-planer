import assert from "node:assert/strict";
import test from "node:test";
import {
  getLaunchBlockers,
  isCampaignAlreadyLaunched,
} from "../src/services/campaign-launch.service.js";

test("blocks launch until the campaign plan and required assets are approved", () => {
  const recommendations = [{ channelName: "Meta Ads", selected: true }];
  const blockers = getLaunchBlockers("APPROVED", recommendations, [
    { channelName: "Meta Ads", assetType: "ADVERTISEMENT_COPY", status: "APPROVED" },
  ]);

  assert.equal(blockers.length, 2);
  assert.match(blockers.join(","), /LANDING_PAGE/);
  assert.match(blockers.join(","), /REGISTRATION_FORM/);
});

test("allows launch only when all required assets are approved", () => {
  const recommendations = [{ channelName: "Meta Ads", selected: true }];
  const assets = [
    { channelName: "Meta Ads", assetType: "ADVERTISEMENT_COPY", status: "APPROVED" },
    { channelName: "Meta Ads", assetType: "LANDING_PAGE", status: "APPROVED" },
    { channelName: "Meta Ads", assetType: "REGISTRATION_FORM", status: "APPROVED" },
  ];

  assert.deepEqual(getLaunchBlockers("APPROVED", recommendations, assets), []);
});

test("identifies repeated launch requests as already complete", () => {
  assert.equal(isCampaignAlreadyLaunched("LAUNCHED"), true);
  assert.equal(isCampaignAlreadyLaunched("LIVE"), true);
  assert.equal(isCampaignAlreadyLaunched("APPROVED"), false);
});
