// Sample codebase with deliberate tech debt for the night crew to work on.
// TODO: support discount codes
export function cartTotal(items) {
  let total = 0;
  for (const item of items) {
    total += item.price * item.qty;
  }

  console.log("cart total", total);
  return total;
}

export function isFreeShipping(total) {
  return total == 0 || total >= 50;
}

export function itemCount(items) {
  var count = 0;
  for (const item of items) {
    count += item.qty;
  }
  return count;
}
