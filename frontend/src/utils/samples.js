export const SAMPLE_SNIPPETS = [
  {
    id: 'fib-slow',
    label: 'Slow Recursive Fibonacci (Python)',
    recommendedTask: 'complexity',
    code: `def fibonacci(n):
    if n <= 1:
        return n
    return fibonacci(n - 1) + fibonacci(n - 2)

def print_sequence(limit):
    results = []
    for i in range(limit):
        results.append(fibonacci(i))
    return results

print(print_sequence(35))`,
  },
  {
    id: 'sql-xss-bug',
    label: 'Security & Logic Bugs (Node/JS)',
    recommendedTask: 'bugs',
    code: `var API_SECRET = "sk_live_demo_99887766";

async function getUserProfile(db, req, res) {
  const userId = req.query.id;
  const query = "SELECT * FROM users WHERE id = " + userId;

  try {
    const user = await db.query(query);
    if (user.length = 0) {
      return res.status(404).send("Not found");
    }
    res.send("<h1>Welcome " + user[0].name + "</h1>");
  } catch (err) {}
}`,
  },
  {
    id: 'legacy-refactor',
    label: 'Legacy Callback & Loop (JS)',
    recommendedTask: 'refactor',
    code: `function processOrders(orders) {
  var total = 0;
  var activeNames = [];
  for (var i = 0; i < orders.length; i++) {
    if (orders[i].status == 'active') {
      if (orders[i].price > 0) {
        total = total + orders[i].price * orders[i].qty;
        activeNames.push(orders[i].customer.toUpperCase());
      }
    }
  }
  return { total: total, customers: activeNames };
}`,
  },
  {
    id: 'cpp-pointer-bug',
    label: 'Memory & Bounds Bug (C++)',
    recommendedTask: 'bugs',
    code: `#include <iostream>
#include <cstring>

void greetUser(const char* input) {
    char buffer[16];
    strcpy(buffer, input);
    std::cout << "Hello, " << buffer << std::endl;
}

int* createArray(int n) {
    int arr[10];
    for (int i = 0; i <= n; i++) {
        arr[i] = i * 2;
    }
    return arr;
}`,
  },
];

export const TASK_OPTIONS = [
  {
    value: 'explain',
    label: 'Explain Code',
    shortLabel: 'Explain',
    description: 'Step-by-step logic & edge-case walkthrough',
  },
  {
    value: 'refactor',
    label: 'Refactor & Optimize',
    shortLabel: 'Refactor',
    description: 'Clean idioms, modularity & visual diff',
  },
  {
    value: 'bugs',
    label: 'Find Bugs & Security',
    shortLabel: 'Debug & SAST',
    description: 'Logic flaws, vulnerabilities & fixed patch',
  },
  {
    value: 'tests',
    label: 'Generate Unit Tests',
    shortLabel: 'Unit Tests',
    description: 'Runnable test suite with boundary cases',
  },
  {
    value: 'complexity',
    label: 'Big-O Complexity Audit',
    shortLabel: 'Complexity',
    description: 'Time & space bottlenecks + optimal rewrite',
  },
  {
    value: 'convert',
    label: 'Convert Language',
    shortLabel: 'Translate',
    description: 'Idiomatic cross-language code translation',
  },
];

export const TARGET_LANGUAGES = [
  'Python',
  'JavaScript',
  'TypeScript',
  'C++',
  'Java',
  'Go',
  'Rust',
];
