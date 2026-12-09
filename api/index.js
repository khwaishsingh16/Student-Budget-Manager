import crypto from "crypto";
import express from "express";
import path from "path";
import fs from "fs";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

const JWT_SECRET = process.env.JWT_SECRET || crypto.randomBytes(32).toString("hex");
const CATEGORIES = ["Food", "Travel", "Rent", "Study", "Entertainment", "Other"];

function resolveDataDir() {
  if (process.env.VERCEL) {
    return path.join("/tmp", "budgetbuddy-data");
  }
  const localDir = path.resolve(process.cwd(), "data");
  try {
    if (!fs.existsSync(localDir)) {
      fs.mkdirSync(localDir, { recursive: true });
    }
    return localDir;
  } catch {
    return path.join("/tmp", "budgetbuddy-data");
  }
}

const DATA_DIR = resolveDataDir();
const DB_FILE = path.join(DATA_DIR, "budgetbuddy.json");

function currentMonthStr() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

function normalizeMonth(m) {
  if (typeof m === "string" && /^\d{4}-\d{2}$/.test(m.trim())) return m.trim();
  return currentMonthStr();
}

function shiftMonth(monthStr, delta) {
  const [y, m] = monthStr.split("-").map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

function addDays(dateStr, days) {
  const d = new Date(`${dateStr}T00:00:00`);
  d.setDate(d.getDate() + days);
  return d.toISOString().split("T")[0];
}

function addOneMonth(dateStr) {
  const d = new Date(`${dateStr}T00:00:00`);
  d.setMonth(d.getMonth() + 1);
  return d.toISOString().split("T")[0];
}

function signUserToken(user) {
  return jwt.sign(
    {
      userId: user.userId,
      email: user.email,
      name: user.name,
      college: user.college,
      course: user.course,
      year: user.year,
    },
    JWT_SECRET,
    { expiresIn: "24h" }
  );
}

function seedUserFinancialData(db, userId) {
  const thisMonth = currentMonthStr();
  const prevMonth = shiftMonth(thisMonth, -1);
  const twoMonthsAgo = shiftMonth(thisMonth, -2);
  const today = new Date().toISOString().split("T")[0];

  db.plans.push(
    {
      planId: db.nextId++,
      userId,
      month: prevMonth,
      income: 14000,
      categories: { Food: 3800, Travel: 1400, Rent: 5000, Study: 1500, Entertainment: 1300, Other: 1000 },
    },
    {
      planId: db.nextId++,
      userId,
      month: thisMonth,
      income: 15000,
      categories: { Food: 4000, Travel: 1500, Rent: 5000, Study: 1500, Entertainment: 1500, Other: 1500 },
    }
  );

  const sampleExpenses = [
    { amount: 5000, category: "Rent", expenseDate: `${thisMonth}-02`, note: "Hostel room rent" },
    { amount: 1850, category: "Food", expenseDate: `${thisMonth}-04`, note: "College mess & canteen pass" },
    { amount: 620, category: "Travel", expenseDate: `${thisMonth}-05`, note: "Metro smart card recharge" },
    { amount: 1650, category: "Study", expenseDate: `${thisMonth}-06`, note: "Data Structures textbook & notes" },
    { amount: 480, category: "Food", expenseDate: today, note: "Evening coffee & snacks with friends" },
    { amount: 450, category: "Entertainment", expenseDate: today, note: "Weekend movie ticket" },
    { amount: 320, category: "Other", expenseDate: `${thisMonth}-07`, note: "Laundry & toiletries" },
    { amount: 5000, category: "Rent", expenseDate: `${prevMonth}-02`, note: "Hostel room rent" },
    { amount: 3450, category: "Food", expenseDate: `${prevMonth}-14`, note: "Mess fee & campus cafe" },
    { amount: 1200, category: "Travel", expenseDate: `${prevMonth}-18`, note: "Bus pass & auto rides" },
    { amount: 1100, category: "Study", expenseDate: `${prevMonth}-20`, note: "Lab manual & printouts" },
    { amount: 8900, category: "Other", expenseDate: `${twoMonthsAgo}-15`, note: "Semester registration & hostel deposit" },
  ];

  for (const e of sampleExpenses) {
    db.expenses.push({
      expenseId: db.nextId++,
      userId,
      amount: e.amount,
      category: e.category,
      expenseDate: e.expenseDate,
      note: e.note,
    });
  }

  db.reminders.push(
    {
      reminderId: db.nextId++,
      userId,
      title: "Library Late Book Fine",
      amount: 150,
      dueDate: addDays(today, -2),
      category: "Study",
      repeatType: "none",
      status: "PENDING",
    },
    {
      reminderId: db.nextId++,
      userId,
      title: "Hostel Wi-Fi Recharge",
      amount: 599,
      dueDate: addDays(today, 2),
      category: "Other",
      repeatType: "monthly",
      status: "PENDING",
    },
    {
      reminderId: db.nextId++,
      userId,
      title: "Next Month Hostel Rent",
      amount: 5000,
      dueDate: addDays(today, 12),
      category: "Rent",
      repeatType: "monthly",
      status: "PENDING",
    },
    {
      reminderId: db.nextId++,
      userId,
      title: "Campus Mess Monthly Fee",
      amount: 2800,
      dueDate: addDays(today, -5),
      category: "Food",
      repeatType: "monthly",
      status: "PAID",
    }
  );

  if (!db.splits) db.splits = [];
  db.splits.push(
    {
      splitId: db.nextId++,
      userId,
      title: "Hostel Pizza Night",
      totalAmount: 1200,
      category: "Food",
      splitDate: today,
      paidBy: "Me",
      participants: [
        { participantId: db.nextId++, name: "Me", shareAmount: 400, settled: true },
        { participantId: db.nextId++, name: "Rohan", shareAmount: 400, settled: false },
        { participantId: db.nextId++, name: "Priya", shareAmount: 400, settled: true },
      ],
    },
    {
      splitId: db.nextId++,
      userId,
      title: "Shared Cab to Railway Station",
      totalAmount: 600,
      category: "Travel",
      splitDate: addDays(today, -1),
      paidBy: "Rohan",
      participants: [
        { participantId: db.nextId++, name: "Me", shareAmount: 200, settled: false },
        { participantId: db.nextId++, name: "Rohan", shareAmount: 200, settled: true },
        { participantId: db.nextId++, name: "Kabir", shareAmount: 200, settled: false },
      ],
    }
  );
}

function loadDb() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_FILE)) {
    const initial = {
      nextId: 1,
      users: [],
      preferences: [],
      plans: [],
      expenses: [],
      reminders: [],
      splits: [],
      supportTickets: [],
      moneyAdditions: [],
    };
    const demoUserId = initial.nextId++;
    initial.users.push({
      userId: demoUserId,
      name: "Aarav Sharma",
      email: "student@budgetbuddy.edu",
      passwordHash: bcrypt.hashSync("password123", 10),
      college: "GLA University",
      course: "B.Tech CSE",
      year: "3rd Year",
      twoFactorEnabled: false,
      twoFactorMethod: "email",
      createdAt: new Date().toISOString(),
    });
    initial.preferences.push({
      prefId: initial.nextId++,
      userId: demoUserId,
      currency: "₹",
      monthStartDay: 1,
      budgetAlerts: true,
      alertThreshold: 80,
      paymentReminders: true,
      theme: "system",
    });
    seedUserFinancialData(initial, demoUserId);
    fs.writeFileSync(DB_FILE, JSON.stringify(initial, null, 2));
    return initial;
  }
  const parsed = JSON.parse(fs.readFileSync(DB_FILE, "utf-8"));
  if (!parsed.splits) parsed.splits = [];
  if (!parsed.supportTickets) parsed.supportTickets = [];
  if (!parsed.moneyAdditions) parsed.moneyAdditions = [];
  return parsed;
}

function saveDb(db) {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2));
}

function computeUrgency(dueDate, status) {
  if (status === "PAID") return "paid";
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const due = new Date(`${dueDate}T00:00:00`);
  const diffDays = Math.round((due.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays < 0) return "overdue";
  if (diffDays <= 3) return "soon";
  return "upcoming";
}

function authMiddleware(req, res, next) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) {
    res.status(401).json({ message: "Unauthorized. Please log in." });
    return;
  }
  const token = header.slice(7);
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    const db = loadDb();
    let user = db.users.find((u) => u.userId === payload.userId);
    const normEmail = payload.email ? String(payload.email).trim().toLowerCase() : undefined;

    if (!user && process.env.VERCEL && normEmail) {
      user = db.users.find((u) => u.email === normEmail);
      if (!user) {
        const assignedId = Number(payload.userId) || db.nextId++;
        if (db.nextId <= assignedId) {
          db.nextId = assignedId + 1;
        }
        user = {
          userId: assignedId,
          name: payload.name ? String(payload.name).trim() : "Student",
          email: normEmail,
          passwordHash: bcrypt.hashSync(crypto.randomBytes(24).toString("hex"), 10),
          college: payload.college ? String(payload.college).trim() : "University",
          course: payload.course ? String(payload.course).trim() : "Student",
          year: payload.year ? String(payload.year).trim() : "1st Year",
          twoFactorEnabled: false,
          twoFactorMethod: "email",
          createdAt: new Date().toISOString(),
        };
        db.users.push(user);
        db.preferences.push({
          prefId: db.nextId++,
          userId: assignedId,
          currency: "₹",
          monthStartDay: 1,
          budgetAlerts: true,
          alertThreshold: 80,
          paymentReminders: true,
          theme: "system",
        });
        seedUserFinancialData(db, assignedId);
        saveDb(db);
      }
    }

    if (!user || (normEmail && user.email !== normEmail)) {
      res.status(401).json({ message: "Session expired. Please log in again." });
      return;
    }
    req.userId = user.userId;
    next();
  } catch {
    res.status(401).json({ message: "Session expired. Please log in again." });
  }
}

export function createApiApp() {
  const app = express();

  // Restore original path when invoked via Vercel rewrite (/api/index?__path=/api/...)
  app.use((req, _res, next) => {
    const rawUrl = req.url || "/";
    const qIdx = rawUrl.indexOf("?");
    if (qIdx !== -1) {
      const params = new URLSearchParams(rawUrl.slice(qIdx + 1));
      const rewrittenPath = params.get("__path");
      if (rewrittenPath && rewrittenPath.startsWith("/api")) {
        params.delete("__path");
        const qs = params.toString();
        req.url = qs ? `${rewrittenPath}?${qs}` : rewrittenPath;
      }
    }
    if ((req.url === "/api/index" || req.url === "/") && req.originalUrl?.startsWith("/api/")) {
      req.url = req.originalUrl;
    }
    next();
  });

  app.use(express.json());

  const router = express.Router();

  // Health check
  router.get("/health", (_req, res) => {
    res.json({ ok: true, runtime: process.env.VERCEL ? "vercel" : "node" });
  });

  // --- AUTH ---
  router.post("/auth/register", async (req, res, next) => {
    try {
      const { name, email, password, college, course, year } = req.body || {};
      if (!name || !email || !password || !college || !course || !year) {
        res.status(400).json({ message: "All registration fields are required." });
        return;
      }
      if (String(password).length < 6) {
        res.status(400).json({ message: "Password must be at least 6 characters." });
        return;
      }

      const db = loadDb();
      const normEmail = String(email).trim().toLowerCase();
      if (db.users.some((u) => u.email === normEmail)) {
        res.status(400).json({ message: "An account with this email already exists." });
        return;
      }

      const userId = db.nextId++;
      const passwordHash = await bcrypt.hash(String(password), 10);
      const user = {
        userId,
        name: String(name).trim(),
        email: normEmail,
        passwordHash,
        college: String(college).trim(),
        course: String(course).trim(),
        year: String(year).trim(),
        twoFactorEnabled: false,
        twoFactorMethod: "email",
        createdAt: new Date().toISOString(),
      };
      const prefs = {
        prefId: db.nextId++,
        userId,
        currency: "₹",
        monthStartDay: 1,
        budgetAlerts: true,
        alertThreshold: 80,
        paymentReminders: true,
        theme: "system",
      };
      db.users.push(user);
      db.preferences.push(prefs);
      seedUserFinancialData(db, userId);
      saveDb(db);

      const token = signUserToken(user);
      res.status(201).json({
        token,
        user: {
          userId: user.userId,
          name: user.name,
          email: user.email,
          college: user.college,
          course: user.course,
          year: user.year,
          twoFactorEnabled: false,
          twoFactorMethod: "email",
        },
        preferences: prefs,
      });
    } catch (err) {
      next(err);
    }
  });

  router.post("/auth/login", async (req, res, next) => {
    try {
      const { email, password, otpCode } = req.body || {};
      if (!email || !password) {
        res.status(400).json({ message: "Email and password are required." });
        return;
      }
      const db = loadDb();
      const normEmail = String(email).trim().toLowerCase();
      const user = db.users.find((u) => u.email === normEmail);
      if (!user || !(await bcrypt.compare(String(password), user.passwordHash))) {
        res.status(400).json({ message: "Invalid email or password." });
        return;
      }

      if (user.twoFactorEnabled) {
        if (!otpCode) {
          const generatedOtp = String(Math.floor(100000 + Math.random() * 900000));
          user.pendingOtp = generatedOtp;
          saveDb(db);
          res.json({
            requiresTwoFactor: true,
            email: user.email,
            method: user.twoFactorMethod || "email",
            demoOtp: generatedOtp,
          });
          return;
        }
        if (String(otpCode).trim() !== user.pendingOtp) {
          res.status(400).json({ message: "Invalid 6-digit 2FA verification code." });
          return;
        }
        user.pendingOtp = undefined;
        saveDb(db);
      }

      let prefs = db.preferences.find((p) => p.userId === user.userId);
      if (!prefs) {
        prefs = {
          prefId: db.nextId++,
          userId: user.userId,
          currency: "₹",
          monthStartDay: 1,
          budgetAlerts: true,
          alertThreshold: 80,
          paymentReminders: true,
          theme: "system",
        };
        db.preferences.push(prefs);
        saveDb(db);
      }

      const token = signUserToken(user);
      res.json({
        token,
        user: {
          userId: user.userId,
          name: user.name,
          email: user.email,
          college: user.college,
          course: user.course,
          year: user.year,
          twoFactorEnabled: Boolean(user.twoFactorEnabled),
          twoFactorMethod: user.twoFactorMethod || "email",
        },
        preferences: prefs,
      });
    } catch (err) {
      next(err);
    }
  });

  // --- PROFILE, 2FA & PREFERENCES ---
  router.get("/users/profile", authMiddleware, (req, res) => {
    const db = loadDb();
    const user = db.users.find((u) => u.userId === req.userId);
    if (!user) {
      res.status(404).json({ message: "User not found." });
      return;
    }
    res.json({
      userId: user.userId,
      name: user.name,
      email: user.email,
      college: user.college,
      course: user.course,
      year: user.year,
      twoFactorEnabled: Boolean(user.twoFactorEnabled),
      twoFactorMethod: user.twoFactorMethod || "email",
    });
  });

  router.put("/users/profile", authMiddleware, (req, res) => {
    const { name, email, college, course, year } = req.body || {};
    if (!name || !email || !college || !course || !year) {
      res.status(400).json({ message: "All profile fields are required." });
      return;
    }
    const db = loadDb();
    const user = db.users.find((u) => u.userId === req.userId);
    if (!user) {
      res.status(404).json({ message: "User not found." });
      return;
    }
    const normEmail = String(email).trim().toLowerCase();
    if (normEmail !== user.email && db.users.some((u) => u.email === normEmail)) {
      res.status(400).json({ message: "That email is already in use." });
      return;
    }
    user.name = String(name).trim();
    user.email = normEmail;
    user.college = String(college).trim();
    user.course = String(course).trim();
    user.year = String(year).trim();
    saveDb(db);
    const refreshedToken = signUserToken(user);
    res.json({
      userId: user.userId,
      name: user.name,
      email: user.email,
      college: user.college,
      course: user.course,
      year: user.year,
      twoFactorEnabled: Boolean(user.twoFactorEnabled),
      twoFactorMethod: user.twoFactorMethod || "email",
      token: refreshedToken,
    });
  });

  router.post("/users/2fa/setup", authMiddleware, (req, res) => {
    const method = req.body?.method === "authenticator" ? "authenticator" : "email";
    const db = loadDb();
    const user = db.users.find((u) => u.userId === req.userId);
    if (!user) {
      res.status(404).json({ message: "User not found." });
      return;
    }
    const code = String(Math.floor(100000 + Math.random() * 900000));
    user.pendingOtp = code;
    user.twoFactorMethod = method;
    saveDb(db);
    res.json({
      method,
      demoOtp: code,
      secret: "BBUD-2FA-" + String(user.userId).padStart(4, "0") + "-STUD",
      message: "Enter the 6-digit verification code to activate Two-Factor Authentication.",
    });
  });

  router.post("/users/2fa/verify", authMiddleware, (req, res) => {
    const otpCode = String(req.body?.otpCode || "").trim();
    const db = loadDb();
    const user = db.users.find((u) => u.userId === req.userId);
    if (!user) {
      res.status(404).json({ message: "User not found." });
      return;
    }
    if (!otpCode || otpCode !== user.pendingOtp) {
      res.status(400).json({ message: "Invalid 6-digit verification code." });
      return;
    }
    user.twoFactorEnabled = true;
    user.pendingOtp = undefined;
    saveDb(db);
    res.json({
      userId: user.userId,
      name: user.name,
      email: user.email,
      college: user.college,
      course: user.course,
      year: user.year,
      twoFactorEnabled: true,
      twoFactorMethod: user.twoFactorMethod || "email",
    });
  });

  router.post("/users/2fa/disable", authMiddleware, async (req, res, next) => {
    try {
      const password = String(req.body?.password || "");
      const db = loadDb();
      const user = db.users.find((u) => u.userId === req.userId);
      if (!user) {
        res.status(404).json({ message: "User not found." });
        return;
      }
      if (password && !(await bcrypt.compare(password, user.passwordHash))) {
        res.status(400).json({ message: "Password is incorrect." });
        return;
      }
      user.twoFactorEnabled = false;
      user.pendingOtp = undefined;
      saveDb(db);
      res.json({
        userId: user.userId,
        name: user.name,
        email: user.email,
        college: user.college,
        course: user.course,
        year: user.year,
        twoFactorEnabled: false,
        twoFactorMethod: user.twoFactorMethod || "email",
      });
    } catch (err) {
      next(err);
    }
  });

  router.put("/users/password", authMiddleware, async (req, res, next) => {
    try {
      const { currentPassword, newPassword } = req.body || {};
      if (!currentPassword || !newPassword || String(newPassword).length < 6) {
        res.status(400).json({ message: "New password must be at least 6 characters." });
        return;
      }
      const db = loadDb();
      const user = db.users.find((u) => u.userId === req.userId);
      if (!user || !(await bcrypt.compare(String(currentPassword), user.passwordHash))) {
        res.status(400).json({ message: "Current password is incorrect." });
        return;
      }
      user.passwordHash = await bcrypt.hash(String(newPassword), 10);
      saveDb(db);
      res.json({ message: "Password updated successfully." });
    } catch (err) {
      next(err);
    }
  });

  router.get("/users/preferences", authMiddleware, (req, res) => {
    const db = loadDb();
    let prefs = db.preferences.find((p) => p.userId === req.userId);
    if (!prefs) {
      prefs = {
        prefId: db.nextId++,
        userId: req.userId,
        currency: "₹",
        monthStartDay: 1,
        budgetAlerts: true,
        alertThreshold: 80,
        paymentReminders: true,
        theme: "system",
      };
      db.preferences.push(prefs);
      saveDb(db);
    }
    res.json(prefs);
  });

  router.put("/users/preferences", authMiddleware, (req, res) => {
    const { currency, monthStartDay, budgetAlerts, alertThreshold, paymentReminders, theme } = req.body || {};
    const db = loadDb();
    let prefs = db.preferences.find((p) => p.userId === req.userId);
    if (!prefs) {
      prefs = {
        prefId: db.nextId++,
        userId: req.userId,
        currency: "₹",
        monthStartDay: 1,
        budgetAlerts: true,
        alertThreshold: 80,
        paymentReminders: true,
        theme: "system",
      };
      db.preferences.push(prefs);
    }
    if (currency) prefs.currency = String(currency).trim();
    if (monthStartDay != null) prefs.monthStartDay = Math.min(28, Math.max(1, Number(monthStartDay)));
    if (budgetAlerts != null) prefs.budgetAlerts = Boolean(budgetAlerts);
    if (alertThreshold != null) prefs.alertThreshold = Math.min(100, Math.max(50, Number(alertThreshold)));
    if (paymentReminders != null) prefs.paymentReminders = Boolean(paymentReminders);
    if (theme && ["light", "dark", "system"].includes(String(theme))) {
      prefs.theme = theme;
    }
    saveDb(db);
    res.json(prefs);
  });

  // --- SUPPORT CONTACT ---
  router.get("/support/tickets", authMiddleware, (req, res) => {
    const db = loadDb();
    const list = (db.supportTickets || [])
      .filter((t) => t.userId === req.userId)
      .sort((a, b) => b.ticketId - a.ticketId);
    res.json(list);
  });

  router.post("/support/contact", authMiddleware, (req, res) => {
    const { subject, category, message } = req.body || {};
    if (!subject || !message) {
      res.status(400).json({ message: "Subject and message are required." });
      return;
    }
    const db = loadDb();
    const user = db.users.find((u) => u.userId === req.userId);
    if (!db.supportTickets) db.supportTickets = [];
    const ticket = {
      ticketId: db.nextId++,
      userId: req.userId,
      name: user?.name || "Student",
      email: user?.email || "",
      subject: String(subject).trim(),
      category: String(category || "General Help").trim(),
      message: String(message).trim(),
      createdAt: new Date().toISOString(),
    };
    db.supportTickets.push(ticket);
    saveDb(db);
    res.status(201).json(ticket);
  });

  // --- PLAN ---
  router.get("/plan", authMiddleware, (req, res) => {
    const month = normalizeMonth(req.query.month);
    const db = loadDb();
    const plan = db.plans.find((p) => p.userId === req.userId && p.month === month);
    const categories = {};
    for (const c of CATEGORIES) {
      categories[c] = plan?.categories?.[c] ?? 0;
    }
    const totalBudgeted = Object.values(categories).reduce((a, b) => a + Number(b || 0), 0);
    res.json({
      planId: plan?.planId ?? null,
      month,
      income: plan?.income ?? 0,
      categories,
      totalBudgeted,
    });
  });

  router.post("/plan", authMiddleware, (req, res) => {
    const { month, income, categories } = req.body || {};
    const normMonth = normalizeMonth(month);
    const numIncome = Math.max(0, Number(income || 0));
    const db = loadDb();
    let plan = db.plans.find((p) => p.userId === req.userId && p.month === normMonth);
    const cleanCats = {};
    for (const c of CATEGORIES) {
      cleanCats[c] = Math.max(0, Number(categories?.[c] || 0));
    }
    if (!plan) {
      plan = {
        planId: db.nextId++,
        userId: req.userId,
        month: normMonth,
        income: numIncome,
        categories: cleanCats,
      };
      db.plans.push(plan);
    } else {
      plan.income = numIncome;
      plan.categories = cleanCats;
    }
    saveDb(db);
    const totalBudgeted = Object.values(cleanCats).reduce((a, b) => a + b, 0);
    res.json({
      planId: plan.planId,
      month: plan.month,
      income: plan.income,
      categories: plan.categories,
      totalBudgeted,
    });
  });

  // --- QUICK ADD MONEY FOR BALANCE / INCOME / SAVINGS ---
  router.post("/dashboard/add-money", authMiddleware, (req, res) => {
    const { target, amount, month, note } = req.body || {};
    const numAmount = Math.round(Number(amount) * 100) / 100;
    if (!["balance", "income", "savings"].includes(String(target))) {
      res.status(400).json({ message: "Target must be balance, income, or savings." });
      return;
    }
    if (!numAmount || numAmount <= 0 || !Number.isFinite(numAmount)) {
      res.status(400).json({ message: "Please enter a valid positive amount." });
      return;
    }

    const normMonth = normalizeMonth(month);
    const db = loadDb();
    if (!db.moneyAdditions) db.moneyAdditions = [];

    if (target === "income") {
      let plan = db.plans.find((p) => p.userId === req.userId && p.month === normMonth);
      if (!plan) {
        const emptyCats = {};
        for (const c of CATEGORIES) emptyCats[c] = 0;
        plan = {
          planId: db.nextId++,
          userId: req.userId,
          month: normMonth,
          income: numAmount,
          categories: emptyCats,
        };
        db.plans.push(plan);
      } else {
        plan.income = Math.round((Number(plan.income || 0) + numAmount) * 100) / 100;
      }
      saveDb(db);
      res.status(201).json({
        target: "income",
        month: normMonth,
        addedAmount: numAmount,
        newIncome: plan.income,
        note: note ? String(note).trim() : "",
      });
      return;
    }

    const record = {
      additionId: db.nextId++,
      userId: req.userId,
      target: String(target),
      amount: numAmount,
      month: normMonth,
      note: note ? String(note).trim() : "",
      createdAt: new Date().toISOString(),
    };
    db.moneyAdditions.push(record);
    saveDb(db);
    res.status(201).json(record);
  });

  // --- EXPENSES ---
  router.get("/expenses", authMiddleware, (req, res) => {
    const { month, category, search } = req.query;
    const db = loadDb();
    let items = db.expenses.filter((e) => e.userId === req.userId);
    if (typeof month === "string" && /^\d{4}-\d{2}$/.test(month)) {
      items = items.filter((e) => e.expenseDate.startsWith(month));
    }
    if (typeof category === "string" && category) {
      items = items.filter((e) => e.category.toLowerCase() === category.toLowerCase());
    }
    if (typeof search === "string" && search) {
      const q = search.toLowerCase();
      items = items.filter((e) => e.note.toLowerCase().includes(q) || e.category.toLowerCase().includes(q));
    }
    items.sort((a, b) => b.expenseDate.localeCompare(a.expenseDate) || b.expenseId - a.expenseId);
    res.json(items);
  });

  router.post("/expenses", authMiddleware, (req, res) => {
    const { amount, category, expenseDate, note } = req.body || {};
    const numAmount = Number(amount);
    if (!numAmount || numAmount <= 0 || !category || !expenseDate) {
      res.status(400).json({ message: "Valid amount, category, and date are required." });
      return;
    }
    const db = loadDb();
    const record = {
      expenseId: db.nextId++,
      userId: req.userId,
      amount: Math.round(numAmount * 100) / 100,
      category: String(category).trim(),
      expenseDate: String(expenseDate).trim(),
      note: note ? String(note).trim() : "",
    };
    db.expenses.push(record);
    saveDb(db);
    res.status(201).json(record);
  });

  router.put("/expenses/:id", authMiddleware, (req, res) => {
    const id = Number(req.params.id);
    const { amount, category, expenseDate, note } = req.body || {};
    const db = loadDb();
    const item = db.expenses.find((e) => e.expenseId === id && e.userId === req.userId);
    if (!item) {
      res.status(404).json({ message: "Expense not found." });
      return;
    }
    const numAmount = Number(amount);
    if (!numAmount || numAmount <= 0 || !category || !expenseDate) {
      res.status(400).json({ message: "Valid amount, category, and date are required." });
      return;
    }
    item.amount = Math.round(numAmount * 100) / 100;
    item.category = String(category).trim();
    item.expenseDate = String(expenseDate).trim();
    item.note = note ? String(note).trim() : "";
    saveDb(db);
    res.json(item);
  });

  router.delete("/expenses/:id", authMiddleware, (req, res) => {
    const id = Number(req.params.id);
    const db = loadDb();
    const idx = db.expenses.findIndex((e) => e.expenseId === id && e.userId === req.userId);
    if (idx === -1) {
      res.status(404).json({ message: "Expense not found." });
      return;
    }
    db.expenses.splice(idx, 1);
    saveDb(db);
    res.json({ message: "Expense deleted successfully." });
  });

  // --- DASHBOARD SUMMARY ---
  router.get("/dashboard/summary", authMiddleware, (req, res) => {
    const month = normalizeMonth(req.query.month);
    const db = loadDb();
    const userPlans = db.plans.filter((p) => p.userId === req.userId);
    const userExpenses = db.expenses
      .filter((e) => e.userId === req.userId)
      .sort((a, b) => b.expenseDate.localeCompare(a.expenseDate) || b.expenseId - a.expenseId);
    const userAdditions = (db.moneyAdditions || []).filter((a) => a.userId === req.userId);

    const balanceAdded = Math.round(
      userAdditions
        .filter((a) => a.target === "balance")
        .reduce((sum, a) => sum + Number(a.amount || 0), 0) * 100
    ) / 100;
    const allSavingsAdded = Math.round(
      userAdditions
        .filter((a) => a.target === "savings")
        .reduce((sum, a) => sum + Number(a.amount || 0), 0) * 100
    ) / 100;
    const monthSavingsAdded = Math.round(
      userAdditions
        .filter((a) => a.target === "savings" && a.month === month)
        .reduce((sum, a) => sum + Number(a.amount || 0), 0) * 100
    ) / 100;

    const totalAllIncome = userPlans.reduce((sum, p) => sum + Number(p.income || 0), 0);
    const totalAllExpenses = userExpenses.reduce((sum, e) => sum + Number(e.amount || 0), 0);
    const totalBalance = Math.round((totalAllIncome + balanceAdded + allSavingsAdded - totalAllExpenses) * 100) / 100;

    const currentPlan = userPlans.find((p) => p.month === month);
    const monthlyIncome = currentPlan ? Number(currentPlan.income || 0) : 0;
    const monthExpenses = userExpenses.filter((e) => e.expenseDate.startsWith(month));
    const monthlyExpenses = Math.round(monthExpenses.reduce((sum, e) => sum + Number(e.amount || 0), 0) * 100) / 100;
    const savings = Math.round((monthlyIncome - monthlyExpenses + monthSavingsAdded) * 100) / 100;
    const totalBudgetLimit = currentPlan
      ? Object.values(currentPlan.categories).reduce((a, b) => a + Number(b || 0), 0)
      : 0;
    const budgetUsedPercent = totalBudgetLimit > 0 ? Math.round((monthlyExpenses / totalBudgetLimit) * 1000) / 10 : 0;

    const monthlyTrend = [];
    for (let i = 5; i >= 0; i--) {
      const mStr = shiftMonth(month, -i);
      const total = userExpenses
        .filter((e) => e.expenseDate.startsWith(mStr))
        .reduce((sum, e) => sum + Number(e.amount || 0), 0);
      monthlyTrend.push({ month: mStr, total: Math.round(total * 100) / 100 });
    }

    const categoryBreakdown = {};
    for (const c of CATEGORIES) categoryBreakdown[c] = 0;
    for (const e of monthExpenses) {
      categoryBreakdown[e.category] = Math.round(((categoryBreakdown[e.category] || 0) + e.amount) * 100) / 100;
    }

    const recentTransactions = userExpenses.slice(0, 5);
    const upcomingPayments = db.reminders
      .filter((r) => r.userId === req.userId && r.status !== "PAID")
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate) || a.reminderId - b.reminderId)
      .slice(0, 3)
      .map((r) => ({ ...r, urgency: computeUrgency(r.dueDate, r.status) }));

    res.json({
      month,
      totalBalance,
      monthlyIncome,
      monthlyExpenses,
      savings,
      balanceAdded,
      savingsAdded: monthSavingsAdded,
      totalBudgetLimit,
      budgetUsedPercent,
      monthlyTrend,
      categoryBreakdown,
      recentTransactions,
      upcomingPayments,
    });
  });

  // --- PROGRESS ---
  router.get("/progress", authMiddleware, (req, res) => {
    const month = normalizeMonth(req.query.month);
    const db = loadDb();
    const prefs = db.preferences.find((p) => p.userId === req.userId);
    const alertThreshold = prefs?.alertThreshold ?? 80;
    const plan = db.plans.find((p) => p.userId === req.userId && p.month === month);
    const monthExpenses = db.expenses.filter((e) => e.userId === req.userId && e.expenseDate.startsWith(month));

    const spentByCat = {};
    for (const e of monthExpenses) {
      spentByCat[e.category] = (spentByCat[e.category] || 0) + e.amount;
    }

    let totalSpent = 0;
    let totalBudget = 0;
    const categories = CATEGORIES.map((cat) => {
      const budgetLimit = Number(plan?.categories?.[cat] || 0);
      const spent = Math.round((spentByCat[cat] || 0) * 100) / 100;
      totalSpent += spent;
      totalBudget += budgetLimit;
      const remaining = Math.round((budgetLimit - spent) * 100) / 100;
      const percentage = budgetLimit > 0 ? Math.round((spent / budgetLimit) * 1000) / 10 : spent > 0 ? 100 : 0;
      let status = "normal";
      if ((budgetLimit > 0 && spent > budgetLimit) || (budgetLimit === 0 && spent > 0)) {
        status = "over";
      } else if (percentage >= alertThreshold) {
        status = "warning";
      }
      return { category: cat, budgetLimit, spent, remaining, percentage, status };
    });

    const income = Number(plan?.income || 0);
    const remainingBalance = Math.round((income - totalSpent) * 100) / 100;
    res.json({
      month,
      income,
      totalBudget: Math.round(totalBudget * 100) / 100,
      totalSpent: Math.round(totalSpent * 100) / 100,
      remainingBalance,
      alertThreshold,
      categories,
    });
  });

  // --- NEXT MONTH SUGGESTION ---
  router.get("/suggestion", authMiddleware, (req, res) => {
    const currentMonth = normalizeMonth(req.query.month);
    const nextMonth = shiftMonth(currentMonth, 1);
    const db = loadDb();
    const currentPlan = db.plans.find((p) => p.userId === req.userId && p.month === currentMonth);
    const userExpenses = db.expenses.filter((e) => e.userId === req.userId);

    const byMonthCat = {};
    const currentSpentMap = {};
    for (const e of userExpenses) {
      const m = e.expenseDate.slice(0, 7);
      byMonthCat[m] = byMonthCat[m] || {};
      byMonthCat[m][e.category] = (byMonthCat[m][e.category] || 0) + e.amount;
      if (m === currentMonth) {
        currentSpentMap[e.category] = (currentSpentMap[e.category] || 0) + e.amount;
      }
    }

    let totalSuggested = 0;
    const suggestions = CATEGORIES.map((cat) => {
      const currentLimit = Number(currentPlan?.categories?.[cat] || 0);
      const currentSpent = Math.round((currentSpentMap[cat] || 0) * 100) / 100;
      const historyVals = Object.values(byMonthCat)
        .map((mMap) => mMap[cat] || 0)
        .filter((v) => v > 0);
      const baseAvg =
        historyVals.length > 0 ? historyVals.reduce((a, b) => a + b, 0) / historyVals.length : currentSpent;
      const suggestedLimit = baseAvg > 0 ? Math.round(baseAvg * 1.1 * 100) / 100 : currentLimit;
      const overBudget = currentLimit > 0 && currentSpent > currentLimit;
      totalSuggested += suggestedLimit;
      return { category: cat, currentLimit, currentSpent, suggestedLimit, overBudget };
    });

    res.json({
      currentMonth,
      nextMonth,
      income: Number(currentPlan?.income || 0),
      totalSuggested: Math.round(totalSuggested * 100) / 100,
      suggestions,
    });
  });

  router.post("/suggestion/accept", authMiddleware, (req, res) => {
    const { month, income, categories } = req.body || {};
    const normMonth = normalizeMonth(month);
    const numIncome = Math.max(0, Number(income || 0));
    const db = loadDb();
    let plan = db.plans.find((p) => p.userId === req.userId && p.month === normMonth);
    const cleanCats = {};
    for (const c of CATEGORIES) cleanCats[c] = Math.max(0, Number(categories?.[c] || 0));
    if (!plan) {
      plan = { planId: db.nextId++, userId: req.userId, month: normMonth, income: numIncome, categories: cleanCats };
      db.plans.push(plan);
    } else {
      plan.income = numIncome;
      plan.categories = cleanCats;
    }
    saveDb(db);
    const totalBudgeted = Object.values(cleanCats).reduce((a, b) => a + b, 0);
    res.json({ planId: plan.planId, month: plan.month, income: plan.income, categories: plan.categories, totalBudgeted });
  });

  // --- REMINDERS ---
  router.get("/reminders", authMiddleware, (req, res) => {
    const db = loadDb();
    const list = db.reminders
      .filter((r) => r.userId === req.userId)
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate) || a.reminderId - b.reminderId)
      .map((r) => ({ ...r, urgency: computeUrgency(r.dueDate, r.status) }));
    res.json(list);
  });

  router.post("/reminders", authMiddleware, (req, res) => {
    const { title, amount, dueDate, category, repeatType, status } = req.body || {};
    const numAmount = Number(amount);
    if (!title || !numAmount || numAmount <= 0 || !dueDate || !category) {
      res.status(400).json({ message: "Title, valid amount, due date, and category are required." });
      return;
    }
    const db = loadDb();
    const record = {
      reminderId: db.nextId++,
      userId: req.userId,
      title: String(title).trim(),
      amount: Math.round(numAmount * 100) / 100,
      dueDate: String(dueDate).trim(),
      category: String(category).trim(),
      repeatType: ["none", "weekly", "monthly"].includes(String(repeatType)) ? repeatType : "none",
      status: status === "PAID" ? "PAID" : "PENDING",
    };
    db.reminders.push(record);
    saveDb(db);
    res.status(201).json({ ...record, urgency: computeUrgency(record.dueDate, record.status) });
  });

  router.put("/reminders/:id", authMiddleware, (req, res) => {
    const id = Number(req.params.id);
    const { title, amount, dueDate, category, repeatType, status } = req.body || {};
    const db = loadDb();
    const r = db.reminders.find((x) => x.reminderId === id && x.userId === req.userId);
    if (!r) {
      res.status(404).json({ message: "Reminder not found." });
      return;
    }
    r.title = String(title || r.title).trim();
    r.amount = Math.round(Number(amount || r.amount) * 100) / 100;
    r.dueDate = String(dueDate || r.dueDate).trim();
    r.category = String(category || r.category).trim();
    r.repeatType = ["none", "weekly", "monthly"].includes(String(repeatType)) ? repeatType : r.repeatType;
    if (status === "PAID" || status === "PENDING") r.status = status;
    saveDb(db);
    res.json({ ...r, urgency: computeUrgency(r.dueDate, r.status) });
  });

  router.delete("/reminders/:id", authMiddleware, (req, res) => {
    const id = Number(req.params.id);
    const db = loadDb();
    const idx = db.reminders.findIndex((x) => x.reminderId === id && x.userId === req.userId);
    if (idx === -1) {
      res.status(404).json({ message: "Reminder not found." });
      return;
    }
    db.reminders.splice(idx, 1);
    saveDb(db);
    res.json({ message: "Reminder deleted successfully." });
  });

  router.put("/reminders/:id/paid", authMiddleware, (req, res) => {
    const id = Number(req.params.id);
    const createExpense = Boolean(req.body?.createExpense);
    const db = loadDb();
    const r = db.reminders.find((x) => x.reminderId === id && x.userId === req.userId);
    if (!r) {
      res.status(404).json({ message: "Reminder not found." });
      return;
    }
    r.status = "PAID";
    if (createExpense) {
      db.expenses.push({
        expenseId: db.nextId++,
        userId: req.userId,
        amount: r.amount,
        category: r.category,
        expenseDate: new Date().toISOString().split("T")[0],
        note: `Paid reminder: ${r.title}`,
      });
    }
    if (r.repeatType === "weekly" || r.repeatType === "monthly") {
      db.reminders.push({
        reminderId: db.nextId++,
        userId: req.userId,
        title: r.title,
        amount: r.amount,
        dueDate: r.repeatType === "weekly" ? addDays(r.dueDate, 7) : addOneMonth(r.dueDate),
        category: r.category,
        repeatType: r.repeatType,
        status: "PENDING",
      });
    }
    saveDb(db);
    res.json({ ...r, urgency: computeUrgency(r.dueDate, r.status) });
  });

  // --- SPLIT EXPENSES (SHARED PAYMENTS) ---
  router.get("/splits", authMiddleware, (req, res) => {
    const db = loadDb();
    const list = (db.splits || [])
      .filter((s) => s.userId === req.userId)
      .sort((a, b) => b.splitDate.localeCompare(a.splitDate) || b.splitId - a.splitId);
    res.json(list);
  });

  router.post("/splits", authMiddleware, (req, res) => {
    const { title, totalAmount, category, splitDate, paidBy, splitMode, participants } = req.body || {};
    const numTotal = Number(totalAmount);
    if (!title || !numTotal || numTotal <= 0 || !category || !splitDate || !Array.isArray(participants) || participants.length === 0) {
      res.status(400).json({ message: "Title, valid total amount, category, date, and participants are required." });
      return;
    }
    const db = loadDb();
    if (!db.splits) db.splits = [];

    const payerName = String(paidBy || "Me").trim();
    const equalShare = Math.round((numTotal / participants.length) * 100) / 100;

    const mappedParticipants = participants.map((p) => {
      const pName = String(p.name || "").trim();
      const share =
        splitMode === "custom" && p.shareAmount != null
          ? Math.round(Number(p.shareAmount) * 100) / 100
          : equalShare;
      const isPayer = pName.toLowerCase() === payerName.toLowerCase();
      return {
        participantId: db.nextId++,
        name: pName,
        shareAmount: share,
        settled: p.settled !== undefined ? Boolean(p.settled) : isPayer,
      };
    });

    const record = {
      splitId: db.nextId++,
      userId: req.userId,
      title: String(title).trim(),
      totalAmount: Math.round(numTotal * 100) / 100,
      category: String(category).trim(),
      splitDate: String(splitDate).trim(),
      paidBy: payerName,
      participants: mappedParticipants,
    };
    db.splits.push(record);
    saveDb(db);
    res.status(201).json(record);
  });

  router.put("/splits/:splitId/settle/:participantId", authMiddleware, (req, res) => {
    const splitId = Number(req.params.splitId);
    const participantId = Number(req.params.participantId);
    const db = loadDb();
    const split = (db.splits || []).find((s) => s.splitId === splitId && s.userId === req.userId);
    if (!split) {
      res.status(404).json({ message: "Shared expense not found." });
      return;
    }
    const participant = split.participants.find((p) => p.participantId === participantId);
    if (!participant) {
      res.status(404).json({ message: "Participant not found." });
      return;
    }
    participant.settled = !participant.settled;
    saveDb(db);
    res.json(split);
  });

  router.delete("/splits/:id", authMiddleware, (req, res) => {
    const id = Number(req.params.id);
    const db = loadDb();
    const idx = (db.splits || []).findIndex((s) => s.splitId === id && s.userId === req.userId);
    if (idx === -1) {
      res.status(404).json({ message: "Shared expense not found." });
      return;
    }
    db.splits.splice(idx, 1);
    saveDb(db);
    res.json({ message: "Shared expense deleted successfully." });
  });

  // --- NOTIFICATIONS (MONTHLY SUMMARY + BUDGET WARNINGS + REMINDERS) ---
  router.get("/notifications", authMiddleware, (req, res) => {
    const month = normalizeMonth(req.query.month);
    const db = loadDb();
    const prefs = db.preferences.find((p) => p.userId === req.userId);
    const currency = prefs?.currency || "₹";
    const alertThreshold = prefs?.alertThreshold ?? 80;
    const budgetAlerts = prefs?.budgetAlerts !== false;
    const paymentReminders = prefs?.paymentReminders !== false;

    const notifications = [];

    const plan = db.plans.find((p) => p.userId === req.userId && p.month === month);
    const monthExpenses = db.expenses.filter((e) => e.userId === req.userId && e.expenseDate.startsWith(month));
    const spentByCat = {};
    let totalSpent = 0;
    for (const e of monthExpenses) {
      spentByCat[e.category] = (spentByCat[e.category] || 0) + e.amount;
      totalSpent += e.amount;
    }
    totalSpent = Math.round(totalSpent * 100) / 100;
    const totalBudgetLimit = Object.values(plan?.categories || {}).reduce((sum, v) => sum + Number(v || 0), 0);
    const usedPct = totalBudgetLimit > 0 ? Math.round((totalSpent / totalBudgetLimit) * 100) : 0;
    const remainingBudget = Math.round((totalBudgetLimit - totalSpent) * 100) / 100;

    let topCat = "";
    let topAmt = 0;
    for (const [c, v] of Object.entries(spentByCat)) {
      if (v > topAmt) {
        topAmt = v;
        topCat = c;
      }
    }
    const topPct = totalSpent > 0 ? Math.round((topAmt / totalSpent) * 100) : 0;
    const topLabel = topCat ? ` · Top: ${topCat} (${topPct}%)` : "";

    notifications.push({
      id: `monthly-summary-${month}`,
      kind: "summary",
      severity: "info",
      title: `Monthly Expense Summary (${month})`,
      message:
        totalBudgetLimit > 0
          ? `Spent ${currency}${totalSpent.toFixed(2)} of ${currency}${totalBudgetLimit.toFixed(2)} (${usedPct}%)${topLabel} · Remaining ${currency}${remainingBudget.toFixed(2)}`
          : `Spent ${currency}${totalSpent.toFixed(2)} across ${monthExpenses.length} transaction(s)${topLabel}`,
      targetPage: "spending",
    });

    if (budgetAlerts) {
      for (const cat of CATEGORIES) {
        const limit = Number(plan?.categories?.[cat] || 0);
        const spent = Math.round((spentByCat[cat] || 0) * 100) / 100;
        const pct = limit > 0 ? Math.round((spent / limit) * 100) : spent > 0 ? 100 : 0;

        if ((limit > 0 && spent > limit) || (limit === 0 && spent > 0)) {
          notifications.push({
            id: `budget-over-${cat}`,
            kind: "budget",
            severity: "danger",
            title: `${cat} Over Budget`,
            message: `Spent ${currency}${spent.toFixed(2)} of ${currency}${limit.toFixed(2)} (${pct}%)`,
            targetPage: "progress",
          });
        } else if (pct >= alertThreshold) {
          notifications.push({
            id: `budget-warn-${cat}`,
            kind: "budget",
            severity: "warning",
            title: `${cat} Near Budget Limit`,
            message: `Used ${pct}% (${currency}${spent.toFixed(2)} / ${currency}${limit.toFixed(2)})`,
            targetPage: "progress",
          });
        }
      }
    }

    if (paymentReminders) {
      const reminders = db.reminders
        .filter((r) => r.userId === req.userId && r.status !== "PAID")
        .sort((a, b) => a.dueDate.localeCompare(b.dueDate));

      for (const r of reminders) {
        const urgency = computeUrgency(r.dueDate, r.status);
        if (urgency === "overdue") {
          notifications.push({
            id: `rem-over-${r.reminderId}`,
            kind: "reminder",
            severity: "danger",
            title: `Overdue: ${r.title}`,
            message: `${currency}${Number(r.amount).toFixed(2)} was due on ${r.dueDate}`,
            targetPage: "reminders",
          });
        } else if (urgency === "soon") {
          notifications.push({
            id: `rem-soon-${r.reminderId}`,
            kind: "reminder",
            severity: "warning",
            title: `Due Soon: ${r.title}`,
            message: `${currency}${Number(r.amount).toFixed(2)} due on ${r.dueDate}`,
            targetPage: "reminders",
          });
        }
      }
    }

    res.json(notifications);
  });

  // Mount under both /api and / so Vercel rewrites work regardless of path prefix handling
  app.use("/api", router);
  app.use("/", router);

  app.use("/api", (_req, res) => {
    res.status(404).json({ message: "API endpoint not found." });
  });

  app.use((err, _req, res, _next) => {
    console.error("API error:", err);
    res.status(500).json({ message: "Internal server error. Please try again." });
  });

  return app;
}

const app = createApiApp();
export default app;
