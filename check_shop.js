import fs from 'fs';
import readline from 'readline';

async function findStep() {
  const fileStream = fs.createReadStream('C:/Users/Muhammad Farid Zacky/.gemini/antigravity-ide/brain/d5770796-776e-43c0-8c9a-5bef88b3bc95/.system_generated/logs/transcript.jsonl');
  const rl = readline.createInterface({ input: fileStream, crlfDelay: Infinity });

  for await (const line of rl) {
    if (line.includes('"step_index":12995')) {
      const obj = JSON.parse(line);
      console.log('--- Step 12995:', obj.content);
    }
  }
}

findStep();
