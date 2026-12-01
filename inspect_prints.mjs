import fs from "fs";
import readline from "readline";

async function showStep1603() {
  const fileStream = fs.createReadStream("C:/Users/Muhammad Farid Zacky/.gemini/antigravity/brain/97b27883-514b-4ca8-ab72-43993e1c1a61/.system_generated/logs/transcript_full.jsonl");
  const rl = readline.createInterface({ input: fileStream, crlfDelay: Infinity });
  for await (const line of rl) {
    const obj = JSON.parse(line);
    if (obj.step_index === 1603 || obj.step_index === 1604) {
      console.log("=== STEP", obj.step_index, "===");
      const str = obj.content || JSON.stringify(obj.tool_calls);
      console.log(str.slice(0, 1500));
      fs.writeFileSync(`step_${obj.step_index}.txt`, str);
    }
  }
}
showStep1603();
