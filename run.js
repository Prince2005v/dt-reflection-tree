const fs = require('fs');
const readline = require('readline');

// Load and parse the decision tree
const data = JSON.parse(fs.readFileSync('tree.json', 'utf8'));
const nodes = data.nodes || data.tree || data;

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

let signals = [];
let previousAnswer = "";

function getNode(id) {
  return nodes.find(n => n.id === id);
}

function evaluateRules(rules) {
  for (let rule of rules) {
    if (rule.condition === 'default') return rule.next;
    
    try {
      const conditionFunc = new Function('signals', `return ${rule.condition};`);
      if (conditionFunc(signals)) {
        return rule.next;
      }
    } catch(e) {
      console.log("[System Error Evaluating Logic]", e);
    }
  }
  return null;
}

function processNode(nodeId) {
  if (!nodeId) {
    console.log("\n>>> End of Reflection Tree <<<");
    process.exit(0);
  }

  const node = getNode(nodeId);
  if (!node) {
    console.log("\nError: Node not found ->", nodeId);
    process.exit(1);
  }

  let text = node.text;
  if (text && text.includes("{previous_answer}")) {
    text = text.replace("{previous_answer}", previousAnswer);
  }

  console.log(`\n\x1b[36m[${node.type.toUpperCase()}]\x1b[0m ${text}`);

  if (['start', 'bridge', 'reflection', 'summary'].includes(node.type)) {
    rl.question("\nPress Enter to continue...", () => {
      processNode(node.next);
    });
  } else if (node.type === 'question') {
    node.options.forEach((opt, index) => {
      console.log(`  \x1b[33m${index + 1})\x1b[0m ${opt.text}`);
    });
    
    const askOption = () => {
      rl.question(`\nSelect an option (1-${node.options.length}): `, (answer) => {
        const choiceIndex = parseInt(answer.trim()) - 1;
        if (!isNaN(choiceIndex) && choiceIndex >= 0 && choiceIndex < node.options.length) {
           const selectedOpt = node.options[choiceIndex];
           previousAnswer = selectedOpt.text;
           if (selectedOpt.signal) {
             signals.push(selectedOpt.signal);
           }
           processNode(selectedOpt.next);
        } else {
           console.log("\x1b[31mInvalid selection. Please try again.\x1b[0m");
           askOption();
        }
      });
    };
    askOption();
  } else if (node.type === 'decision') {
    const nextNode = evaluateRules(node.rules);
    processNode(nextNode);
  } else if (node.type === 'end') {
    process.exit(0);
  }
}

// Start execution
const startNode = nodes.find(n => n.type === 'start') || nodes[0];
if (startNode) {
  console.log("\nStarting System...");
  processNode(startNode.id);
} else {
  console.log("Error: Start node not found");
  process.exit(1);
}
