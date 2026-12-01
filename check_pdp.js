import fs from 'fs';

async function check() {
  const res = await fetch('https://americantouristerdemo.myshopify.com/products/yoodle-4-0-backpack');
  const text = await res.text();
  console.log('Status:', res.status);
  const titleMatch = text.match(/<title>(.*?)<\/title>/i);
  console.log('Title:', titleMatch ? titleMatch[1] : 'No title');
  if (text.includes('password')) {
    console.log('Contains "password" - storefront might be password protected!');
  }
}

check();
