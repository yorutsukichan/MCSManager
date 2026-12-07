import { describe, expect, it } from "vitest";
import { instanceRoute, mapLegacyHashRoute, ROUTES } from "../routes";

describe("redesigned routes & legacy hash mapping", () => {
  it("builds clean instance workspace URLs", () => {
    expect(instanceRoute("console", "d1", "i1")).toBe("/instance/console?daemonId=d1&instanceId=i1");
    expect(instanceRoute("files", "d1", "i1")).toBe("/instance/files?daemonId=d1&instanceId=i1");
  });

  it("maps legacy hash routes from backend redirects cleanly", () => {
    expect(mapLegacyHashRoute("#/instances/terminal?daemonId=a&instanceId=b&from=sso")).toBe(
      "/instance/console?daemonId=a&instanceId=b&from=sso"
    );
    expect(mapLegacyHashRoute("#/customer")).toBe(ROUTES.MY_INSTANCES);
    expect(mapLegacyHashRoute("#/node/image")).toBe(ROUTES.NODES_IMAGES);
    expect(mapLegacyHashRoute("#/sso/bind")).toBe(ROUTES.SSO_BIND);
    expect(mapLegacyHashRoute("#/login")).toBe(ROUTES.LOGIN);
    expect(mapLegacyHashRoute("")).toBeNull();
  });
});
