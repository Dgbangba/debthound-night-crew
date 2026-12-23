import assert from "node:assert/strict";
import test from "node:test";
import { cartTotal, isFreeShipping, itemCount } from "../src/cart.mjs";

test("cartTotal sums price*qty", () => {
  assert.equal(cartTotal([{ price: 10, qty: 2 }, { price: 5, qty: 1 }]), 25);
});

test("isFreeShipping at 0 and 50+", () => {
  assert.equal(isFreeShipping(0), true);
  assert.equal(isFreeShipping(50), true);
  assert.equal(isFreeShipping(49), false);
});

test("itemCount sums quantities", () => {
  assert.equal(itemCount([{ qty: 2 }, { qty: 3 }]), 5);
});
