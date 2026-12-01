const res = await fetch("http://127.0.0.1:9293/products/sky-cove-2-pc-set-b-sp55-69e-t");
console.log("Status:", res.status);
const html = await res.text();
console.log("HTML length:", html.length);

const offIdx = html.indexOf("off your order");
if (offIdx !== -1) {
  console.log("FOUND 'off your order'!");
  // Print around the occurrence
  console.log(html.slice(offIdx - 200, offIdx + 300));
} else {
  console.log("Not found 'off your order'");
}

let idx = 0;
let count = 0;
while ((idx = html.indexOf("omnipromo-abercrombie-pill", idx)) !== -1) {
  count++;
  console.log(`Pill #${count}:`, html.slice(idx, idx + 400));
  idx += 26;
}
console.log("Total pills found:", count);

