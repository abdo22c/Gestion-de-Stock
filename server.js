import express from "express";
import session from "express-session";
import { randomBytes } from "node:crypto";
import { all, one, run, transaction, record, hash, matches } from "./database.js";
const app = express();
app.use(express.static("dist"));
app.use(express.json());
app.use(
  session({
    secret: randomBytes(32).toString("hex"),
    resave: false,
    saveUninitialized: false,
    cookie: { httpOnly: true, sameSite: "strict", maxAge: 8 * 3600000 },
  }),
);
function check(condition, message, status = 400) {
  if (!condition) throw Object.assign(new Error(message), { status });
}
function field(value, required = true) {
  check(
    typeof value === "string" && value.length <= 120 && (!required || value.trim()),
    "Vérifiez les champs du formulaire.",
  );
  return value.trim();
}
function integer(value, min = 0) {
  check(
    /^\d+$/.test(String(value)) && Number(value) >= min && Number(value) <= 999999999,
    "Quantité ou identifiant invalide.",
  );
  return Number(value);
}
function password(value) {
  check(
    typeof value === "string" && value.trim().length >= 8 && value.length <= 120,
    "Utilisez au moins 8 caractères pour le mot de passe.",
  );
  return hash(value);
}
function newCode() {
  return randomBytes(10).toString("hex");
}
const profile = "id,name,login,admin,version";

// GST-2 : Vérifier les identifiants et ouvrir une session
app.post("/api/login", (req, res) => {
  const user = one("SELECT * FROM users WHERE login=?", field(req.body.login));
  check(
    user && matches(String(req.body.password), user.password),
    "Identifiant ou mot de passe incorrect.",
    401,
  );
  req.session.uid = user.id;
  req.session.version = user.version;
  res.json({ ok: true });
});
app.post("/api/logout", (req, res) => req.session.destroy(() => res.json({ ok: true })));
// GST-15 : Remplacer le code après usage et invalider les sessions
app.post("/api/reset", (req, res) => {
  const user = one("SELECT * FROM users WHERE login=?", field(req.body.login));
  check(user && matches(field(req.body.code), user.recovery), "Identifiant ou code incorrect.");
  const code = newCode();
  run(
    "UPDATE users SET password=?,recovery=?,version=version+1 WHERE id=?",
    password(req.body.password),
    hash(code),
    user.id,
  );
  res.json({ code });
});
app.use("/api", (req, res, next) => {
  req.user = one(
    "SELECT " + profile + " FROM users WHERE id=? AND version=?",
    req.session.uid ?? 0,
    req.session.version ?? 0,
  );
  check(req.user, "Veuillez vous connecter.", 401);
  next();
});
// GST-6, GST-10, GST-13 : Charger les listes et les statistiques dans React
app.get("/api/data", (req, res) => {
  res.json({
    user: req.user,
    products: all("SELECT * FROM products ORDER BY id DESC"),
    categories: all("SELECT * FROM categories ORDER BY name"),
    suppliers: all("SELECT * FROM suppliers ORDER BY name"),
    movements: all("SELECT * FROM movements ORDER BY date DESC,id DESC"),
    users: req.user.admin ? all("SELECT id,name,login FROM users WHERE admin=0") : [],
  });
});

// GST-16 : Réserver les comptes employés à l'administrateur
app.use("/api/users", (req, res, next) => {
  check(req.user.admin, "Accès réservé à l’administrateur.", 403);
  next();
});
app.post("/api/users", (req, res) => {
  const { name, login, password: secret } = req.body;
  const code = newCode();
  run(
    "INSERT INTO users(name,login,password,recovery) VALUES(?,?,?,?)",
    field(name),
    field(login),
    password(secret),
    hash(code),
  );
  res.json({ code });
});
app.put("/api/users/:id", (req, res) => {
  const { name, login, password: secret } = req.body;
  const id = integer(req.params.id, 1);
  const code = secret ? newCode() : null;
  transaction(() => {
    check(
      run("UPDATE users SET name=?,login=? WHERE id=? AND admin=0", field(name), field(login), id)
        .changes,
      "Employé introuvable.",
    );
    if (secret)
      run(
        "UPDATE users SET password=?,recovery=?,version=version+1 WHERE id=?",
        password(secret),
        hash(code),
        id,
      );
  });
  res.json({ code });
});

// GST-14, GST-11 : Ajouter et modifier les catégories et fournisseurs
for (const table of ["categories", "suppliers"]) {
  function save(req, res) {
    const values = [field(req.body.name)];
    const columns = ["name"];
    if (table === "suppliers") {
      const email = field(req.body.email, false);
      check(!email || /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email), "Adresse e-mail invalide.");
      columns.push("email", "phone");
      values.push(email, field(req.body.phone, false));
    }
    if (req.params.id) {
      const assignments = columns.map((c) => c + "=?").join(",");
      check(
        run(
          "UPDATE " + table + " SET " + assignments + " WHERE id=?",
          ...values,
          integer(req.params.id, 1),
        ).changes,
        "Élément introuvable.",
      );
    } else {
      run(
        "INSERT INTO " +
          table +
          " (" +
          columns.join(",") +
          ") VALUES (" +
          columns.map(() => "?").join(",") +
          ")",
        ...values,
      );
    }
    res.json({ ok: true });
  }
  app.post("/api/" + table, save);
  app.put("/api/" + table + "/:id", save);
}

function productFields(data) {
  return [
    field(data.name),
    field(data.ref),
    integer(data.category, 1),
    data.supplier ? integer(data.supplier, 1) : null,
    integer(data.minimum),
  ];
}
// GST-3 : Enregistrer le produit et son entrée initiale
app.post("/api/products", (req, res) => {
  const stock = integer(req.body.stock);
  transaction(() => {
    const result = run(
      "INSERT INTO products(name,ref,category,supplier,minimum,stock) VALUES(?,?,?,?,?,?)",
      ...productFields(req.body),
      stock,
    );
    if (stock)
      record(
        one("SELECT * FROM products WHERE id=?", result.lastInsertRowid),
        "in",
        stock,
        req.user.name,
      );
  });
  res.json({ ok: true });
});
// GST-4 : Modifier la fiche sans contourner les mouvements
app.put("/api/products/:id", (req, res) => {
  check(
    run(
      "UPDATE products SET name=?,ref=?,category=?,supplier=?,minimum=? WHERE id=?",
      ...productFields(req.body),
      integer(req.params.id, 1),
    ).changes,
    "Produit introuvable.",
  );
  res.json({ ok: true });
});
// GST-5, GST-11, GST-14, GST-16 : Supprimer une fiche autorisée
for (const table of ["products", "suppliers", "categories", "users"]) {
  app.delete("/api/" + table + "/:id", (req, res) => {
    const filter = table === "users" ? " AND admin=0" : "";
    check(
      run("DELETE FROM " + table + " WHERE id=?" + filter, integer(req.params.id, 1)).changes,
      "Élément introuvable.",
    );
    res.json({ ok: true });
  });
}
// GST-8, GST-9 : Valider le sens, empêcher les sorties excessives et tracer le mouvement
app.post("/api/movements", (req, res) => {
  const { type, product, quantity } = req.body;
  check(["in", "out"].includes(type), "Type de mouvement invalide.");
  const amount = integer(quantity, 1);
  transaction(() => {
    const item = one("SELECT * FROM products WHERE id=?", integer(product, 1));
    check(item, "Produit introuvable.");
    const stock = item.stock + (type === "in" ? amount : -amount);
    check(stock >= 0, "Stock insuffisant. Disponible : " + item.stock);
    run("UPDATE products SET stock=? WHERE id=?", integer(stock), item.id);
    record(item, type, amount, req.user.name);
  });
  res.json({ ok: true });
});

app.use((err, req, res, next) => {
  if (err.message.includes("UNIQUE constraint"))
    return res.status(409).json({ error: "Ce nom, cette référence ou cet identifiant existe déjà." });
  if (err.message.includes("FOREIGN KEY"))
    return res
      .status(409)
      .json({
        error:
          "Vérifiez la catégorie ou le fournisseur. Une fiche utilisée par un produit ne peut pas être supprimée.",
      });
  if (!err.status) console.error(err);
  res
    .status(err.status || 500)
    .json({
      error:
        err.status === 400 && err.type
          ? "Requête invalide."
          : err.status
            ? err.message
            : "Erreur du serveur.",
    });
});
const port = Number(process.env.PORT || 3000);
const server = app.listen(port, "127.0.0.1", () => {
  const actualPort = server.address().port;
  if (process.send) process.send(actualPort);
  else console.log("Gestion de Stock sur http://127.0.0.1:" + actualPort);
});
