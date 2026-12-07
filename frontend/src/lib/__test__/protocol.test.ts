import { describe, expect, it } from "vitest";
import { parseForwardAddress } from "../protocol";

describe("protocol address resolution", () => {
  it("converts ws/http daemon addresses cleanly", () => {
    expect(parseForwardAddress("ws://10.0.0.2:24444", "http")).toBe("http://10.0.0.2:24444");
    expect(parseForwardAddress("wss://node.example.com:24444/sub", "http")).toBe(
      "https://node.example.com:24444/sub"
    );
    expect(parseForwardAddress("https://node.example.com:24444", "ws")).toBe(
      "wss://node.example.com:24444"
    );
  });
});
