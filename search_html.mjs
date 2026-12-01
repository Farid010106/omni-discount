const res = await fetch("http://127.0.0.1:9293/products/sky-cove-2-pc-set-b-sp55-69e-t");
const html = await res.text();
console.log("Includes omnipromo:", html.includes("omnipromo"));
console.log("Includes 20%:", html.includes("20%"));
console.log("Includes 46%:", html.includes("46%"));
console.log("Includes Get:", html.includes("Get "));
// Let's search for "discount"
const discountMatches = [...html.matchAll(/discount/gi)];
console.log("Discount matches count:", discountMatches.length);
if (discountMatches.length > 0) {
  console.log("Sample discount context:", html.slice(discountMatches[0].index - 50, discountMatches[0].index + 150));
}

