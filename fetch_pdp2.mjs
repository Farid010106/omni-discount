const res = await fetch("https://americantouristerdemo.myshopify.com/products/sky-cove-2-pc-set-b-sp55-69e-t");
const html = await res.text();
console.log("Title in HTML:", html.match(/<title>(.*?)<\/title>/)?.[1]);
if (html.includes("password")) {
  console.log("Store has password page!");
}
console.log("First 300 chars:", html.slice(0, 300));

