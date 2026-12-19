import test from "node:test";
import assert from "node:assert/strict";
import { isPublicAddress } from "../lib/public-network.mjs";

test("allows ordinary public IPv4 and IPv6 addresses", () => {
  assert.equal(isPublicAddress("8.8.8.8"), true);
  assert.equal(isPublicAddress("1.1.1.1"), true);
  assert.equal(isPublicAddress("2606:4700:4700::1111"), true);
});

test("blocks private, loopback and link-local IPv4 ranges", () => {
  for (const address of ["10.0.0.1", "172.16.0.1", "192.168.1.1", "127.0.0.1", "169.254.10.2", "100.64.0.1"]) {
    assert.equal(isPublicAddress(address), false, address);
  }
});

test("blocks non-public and reserved IPv4 ranges", () => {
  for (const address of ["0.0.0.0", "192.0.2.1", "198.18.0.1", "198.51.100.1", "203.0.113.1", "224.0.0.1", "255.255.255.255"]) {
    assert.equal(isPublicAddress(address), false, address);
  }
});

test("blocks IPv6 loopback, private, link-local and unspecified addresses", () => {
  for (const address of ["::", "::1", "fc00::1", "fd12::1", "fe80::1", "ff02::1"]) {
    assert.equal(isPublicAddress(address), false, address);
  }
});

test("blocks IPv4-mapped IPv6 addresses when embedded IPv4 is private", () => {
  assert.equal(isPublicAddress("::ffff:127.0.0.1"), false);
  assert.equal(isPublicAddress("::ffff:8.8.8.8"), true);
});

test("blocks IPv6 documentation and transition ranges", () => {
  for (const address of ["2001:db8::1", "2001:10::1", "2001::1", "2002::1"]) {
    assert.equal(isPublicAddress(address), false, address);
  }
});

test("rejects malformed addresses", () => {
  for (const address of ["not-an-ip", "999.1.1.1", "2001:::1"]) {
    assert.equal(isPublicAddress(address), false, address);
  }
});
