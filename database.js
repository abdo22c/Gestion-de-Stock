import { DatabaseSync } from "node:sqlite";
import { scryptSync, randomBytes, timingSafeEqual } from "node:crypto";
export const db = new DatabaseSync(process.env.STOCK_DB || "stock.sqlite");
export function run(sql, ...params) {
  return db.prepare(sql).run(...params);
}
export function one(sql, ...params) {
  return db.prepare(sql).get(...params);
}
export function all(sql, ...params) {
  return db.prepare(sql).all(...params);
}

// GST-2, GST-15 : Protéger les mots de passe et codes avec un sel individuel
export function hash(value) {
  const salt = randomBytes(16).toString("hex");
  return salt + ":" + scryptSync(value, salt, 64).toString("hex");
}
export function matches(value, stored) {
  const [salt, key] = stored.split(":");
  return timingSafeEqual(scryptSync(value, salt, 64), Buffer.from(key, "hex"));
}

// GST-3, GST-8, GST-9 : Enregistrer ensemble le stock et son historique
export function transaction(action) {
  db.exec("BEGIN IMMEDIATE");
  try {
    action();
    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

db.exec(`PRAGMA foreign_keys=ON;
CREATE TABLE IF NOT EXISTS users(
id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, login TEXT UNIQUE COLLATE NOCASE,
password TEXT, recovery TEXT, admin INTEGER DEFAULT 0, version INTEGER DEFAULT 1);
CREATE TABLE IF NOT EXISTS categories(id INTEGER PRIMARY KEY AUTOINCREMENT,name TEXT UNIQUE COLLATE NOCASE);
CREATE TABLE IF NOT EXISTS suppliers(id INTEGER PRIMARY KEY AUTOINCREMENT,name TEXT UNIQUE COLLATE NOCASE,email TEXT, phone TEXT);
CREATE TABLE IF NOT EXISTS products(id INTEGER PRIMARY KEY AUTOINCREMENT,name TEXT,ref TEXT UNIQUE COLLATE NOCASE,
category INTEGER NOT NULL REFERENCES categories(id),supplier INTEGER REFERENCES suppliers(id),
stock INTEGER CHECK(stock>=0), minimum INTEGER);
CREATE TABLE IF NOT EXISTS movements(id INTEGER PRIMARY KEY AUTOINCREMENT, date TEXT, product TEXT,ref TEXT,
type TEXT,quantity INTEGER, author TEXT);`);

// GST-10 : Conserver les noms au moment de l'opération, même après suppression
export function record(product, type, quantity, author, date = new Date()) {
  run(
    "INSERT INTO movements(date,product,ref,type,quantity,author) VALUES(?,?,?,?,?,?)",
    date.toISOString(),
    product.name,
    product.ref,
    type,
    quantity,
    author,
  );
}

// GST-13 : Initialiser une seule fois les données de démonstration
if (!one("SELECT id FROM users"))
  transaction(() => {
    run(
      "INSERT INTO users(name,login,password,recovery,admin) VALUES(?,?,?,?,1)",
      "Camille Martin",
      "admin",
      hash("Admin123!"),
      hash("Demo-Admin-2026"),
    );
    run(
      "INSERT INTO users(name,login,password,recovery) VALUES(?,?,?,?)",
      "Lucas Bernard",
      "lucas",
      hash("Stock123!"),
      hash("Demo-Lucas-2026"),
    );
    for (const name of ["Informatique", "Mobilier", "Papeterie", "Accessoires"])
      run("INSERT INTO categories(name) VALUES(?)", name);
    for (const name of ["Tech Distribution", "Bureau Plus", "Mobilis"])
      run(
        "INSERT INTO suppliers(name,email,phone) VALUES(?,?,?)",
        name,
        "contact@" + name.toLowerCase().replaceAll(" ", "") + ".example",
        "",
      );
    const items = [
      ["Souris sans fil", 1, 1, 3, 10],
      ["Chaise de bureau", 2, 3, 2, 5],
      ["Ramette papier A4", 3, 2, 5, 15],
      ["Câble USB-C", 4, 1, 4, 10],
      ["Clavier mécanique", 1, 1, 86, 10],
      ["Écran Dell 24 pouces", 1, 1, 65, 8],
      ["Bureau réglable", 2, 3, 36, 5],
      ["Carnet A5", 3, 2, 172, 20],
      ["Stylo bille bleu", 3, 2, 340, 25],
      ["Casque audio", 4, 1, 48, 5],
      ["Ordinateur portable", 1, 1, 92, 12],
      ["Lampe de bureau", 2, 3, 42, 6],
      ["Classeur A4", 3, 2, 125, 15],
      ["Adaptateur HDMI", 4, 1, 95, 10],
      ["Webcam HD", 1, 1, 72, 10],
      ["Tapis de souris", 4, 1, 61, 8],
    ];
    items.forEach(([name, category, supplier, stock, min], i) =>
      run(
        "INSERT INTO products(name,ref,category,supplier,stock,minimum) VALUES(?,?,?,?,?,?)",
        name,
        "PRD-" + String(i + 1).padStart(3, "0"),
        category,
        supplier,
        stock,
        min,
      ),
    );
    const products = all("SELECT * FROM products");
    const incoming = [32, 54, 38, 72, 49, 81, 62],
      outgoing = [14, 29, 19, 37, 24, 48, 31];
    for (let day = 0; day < 7; day++) {
      const date = new Date();
      date.setDate(date.getDate() - 6 + day);
      const availableMinutes = date.getHours() * 60 + date.getMinutes();
      date.setMinutes(date.getMinutes() - Math.min(18, availableMinutes));
      record(products[[5, 6, 9, 10, 13, 7, 4][day]], "in", incoming[day], "Camille Martin", date);
      date.setMinutes(date.getMinutes() + Math.min(12, availableMinutes));
      record(products[[0, 1, 2, 3, 11, 12, 8][day]], "out", outgoing[day], "Lucas Bernard", date);
    }
  });
