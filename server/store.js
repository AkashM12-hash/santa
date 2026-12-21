const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const EMPLOYEES_PATH = path.join(__dirname, 'data', 'employees.json');
const ASSIGNMENTS_PATH = path.join(__dirname, 'data', 'assignments.json');

/**
 * Normalize email for case-insensitive matching.
 */
function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

/**
 * Load the 24 employees from employees.json.
 */
function loadEmployees() {
  const raw = fs.readFileSync(EMPLOYEES_PATH, 'utf8');
  return JSON.parse(raw);
}

/**
 * Fisher-Yates shuffle using crypto.randomInt for unbiased randomness.
 */
function shuffle(items) {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = crypto.randomInt(0, i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Generate a uniformly random derangement of employees
 * so every employee gives to 1 unique colleague and never to themselves.
 */
function generateDerangement(employees) {
  if (employees.length < 2) {
    throw new Error('At least 2 employees are required for Secret Santa.');
  }

  let receivers = shuffle(employees);
  while (employees.some((giver, idx) => giver.id === receivers[idx].id)) {
    receivers = shuffle(employees);
  }

  const pool = {};
  employees.forEach((giver, idx) => {
    pool[normalizeEmail(giver.email)] = receivers[idx].id;
  });
  return pool;
}

/**
 * Read or initialize assignments.json.
 */
function loadOrInitAssignments(employees) {
  if (fs.existsSync(ASSIGNMENTS_PATH)) {
    const raw = fs.readFileSync(ASSIGNMENTS_PATH, 'utf8');
    const parsed = JSON.parse(raw);
    if (parsed && parsed.pool && parsed.revealed) {
      return parsed;
    }
  }

  const initial = {
    createdAt: new Date().toISOString(),
    pool: generateDerangement(employees),
    revealed: {},
  };
  fs.writeFileSync(ASSIGNMENTS_PATH, JSON.stringify(initial, null, 2), 'utf8');
  return initial;
}

// Simple in-process mutex to serialize state updates safely
let writeChain = Promise.resolve();
function withLock(fn) {
  const next = writeChain.then(fn, fn);
  writeChain = next.catch(() => {});
  return next;
}

function findEmployeeByEmail(email) {
  const normalized = normalizeEmail(email);
  if (!normalized) return null;
  const employees = loadEmployees();
  return employees.find((emp) => normalizeEmail(emp.email) === normalized) || null;
}

async function getLoginStatus(email) {
  return withLock(() => {
    const normalized = normalizeEmail(email);
    const employees = loadEmployees();
    const employee = employees.find((emp) => normalizeEmail(emp.email) === normalized);
    if (!employee) {
      return { found: false };
    }

    const assignments = loadOrInitAssignments(employees);
    const alreadyAllotted = Boolean(assignments.revealed[normalized]);

    return {
      found: true,
      employee: {
        id: employee.id,
        name: employee.name,
      },
      alreadyAllotted,
      totalParticipants: employees.length,
      allottedCount: Object.keys(assignments.revealed).length,
    };
  });
}

async function claimSpin(email) {
  return withLock(() => {
    const normalized = normalizeEmail(email);
    const employees = loadEmployees();
    const employee = employees.find((emp) => normalizeEmail(emp.email) === normalized);
    if (!employee) {
      return { status: 'unauthorized' };
    }

    const assignments = loadOrInitAssignments(employees);

    // If already allotted, never return the recipient name again
    if (assignments.revealed[normalized]) {
      return {
        status: 'already_allotted',
        allottedAt: assignments.revealed[normalized].assignedAt,
      };
    }

    const recipientId = assignments.pool[normalized];
    const recipient = employees.find((emp) => emp.id === recipientId);

    if (!recipient || recipient.id === employee.id) {
      throw new Error('Invalid assignment state detected.');
    }

    assignments.revealed[normalized] = {
      recipientId: recipient.id,
      assignedAt: new Date().toISOString(),
    };

    fs.writeFileSync(ASSIGNMENTS_PATH, JSON.stringify(assignments, null, 2), 'utf8');

    return {
      status: 'allotted',
      recipientName: recipient.name,
    };
  });
}

function getReelNames(excludeEmail) {
  const normalized = normalizeEmail(excludeEmail);
  const employees = loadEmployees();
  const names = employees
    .filter((emp) => normalizeEmail(emp.email) !== normalized)
    .map((emp) => emp.name);
  return shuffle(names);
}

function getStats() {
  const employees = loadEmployees();
  if (!fs.existsSync(ASSIGNMENTS_PATH)) {
    return {
      totalParticipants: employees.length,
      allottedCount: 0,
    };
  }
  try {
    const raw = fs.readFileSync(ASSIGNMENTS_PATH, 'utf8');
    const parsed = JSON.parse(raw);
    return {
      totalParticipants: employees.length,
      allottedCount: parsed && parsed.revealed ? Object.keys(parsed.revealed).length : 0,
    };
  } catch {
    return {
      totalParticipants: employees.length,
      allottedCount: 0,
    };
  }
}

module.exports = {
  getLoginStatus,
  claimSpin,
  getReelNames,
  getStats,
};
