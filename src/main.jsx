import React, { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource-variable/inter";
import "./style.css";
import { Brand, api } from "./shared";
import {
  LayoutDashboard,
  Package,
  Tags,
  Truck,
  ArrowLeftRight,
  Users,
  LogOut,
  Bell,
  Plus,
  Layers,
  ChevronRight,
  Search,
  Pencil,
  Trash2,
  TriangleAlert,
  Box,
  Monitor,
  Armchair,
  FileText,
  Headphones,
  ArrowDownLeft,
  ArrowUpRight,
  CalendarDays,
  PanelLeft,
  ArrowRight,
} from "lucide-react";
import { Login, Editor } from "./forms";
import Chart from "./Chart";

const pages = {
  home: ["Tableau de bord", LayoutDashboard],
  products: ["Produits", Package, "Ajouter un produit"],
  categories: ["Catégories", Tags, "Ajouter une catégorie"],
  suppliers: ["Fournisseurs", Truck, "Ajouter un fournisseur"],
  movements: ["Mouvements", ArrowLeftRight],
  alerts: ["Alertes de stock", Bell],
  users: ["Employés", Users, "Ajouter un employé"],
};

const number = (value) => value.toLocaleString("fr-FR");
const dateLabel = (date) =>
  date.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
function ProductIcon({ name }) {
  const [Icon, color] = /souris|clavier|écran|ordinateur|webcam/i.test(name)
    ? [Monitor, "blue"]
    : /chaise|bureau/i.test(name)
      ? [Armchair, "purple"]
      : /papier|carnet|stylo|classeur/i.test(name)
        ? [FileText, "orange"]
        : /câble|casque|adaptateur/i.test(name)
          ? [Headphones, "green"]
          : [Box, "blue"];
  return (
    <span className={"tile " + color}>
      <Icon size={18} />
    </span>
  );
}
// GST-10 : Afficher le journal par ordre chronologique décroissant
function History({ rows }) {
  return (
    <Table headers={["Produit", "Type", "Quantité", "Effectué par", "Date et heure"]}>
      {rows.map((m) => {
        const entry = m.type === "in";
        const Icon = entry ? ArrowDownLeft : ArrowUpRight;
        return (
          <tr key={m.id}>
            <td>
              <div className="line">
                <ProductIcon name={m.product} />
                <strong>{m.product}</strong>
              </div>
            </td>
            <td>
              <span className={"badge " + (entry ? "green" : "orange")}>
                <Icon size={15} />
                {entry ? "Entrée" : "Sortie"}
              </span>
            </td>
            <td>
              <strong>
                {entry ? "+" : "−"}
                {number(m.quantity)}
              </strong>
            </td>
            <td>{m.author}</td>
            <td>
              {new Date(m.date).toLocaleString("fr-FR", {
                day: "2-digit",
                month: "short",
                year: "numeric",
                hour: "2-digit",
                minute: "2-digit",
              })}
            </td>
          </tr>
        );
      })}
    </Table>
  );
}
function Table({ headers, children }) {
  const tableRef = React.useRef(null);
  useEffect(() => {
    // GST-6, GST-10 : Répéter les en-têtes sur les fiches mobiles
    for (const row of tableRef.current.tBodies[0].rows) {
      Array.from(row.cells).forEach(
        (cell, i) => (cell.dataset.label = cell.colSpan === 1 ? headers[i] : ""),
      );
    }
  });

  return (
    <div className="scroll">
      <table ref={tableRef}>
        <thead>
          <tr>
            {headers.map((h) => (
              <th key={h}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {children.length ? (
            children
          ) : (
            <tr>
              <td colSpan={headers.length}>Aucun résultat.</td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

// GST-13 : Calculer les indicateurs sur les sept derniers jours civils
function Dashboard({ data, alerts, go, open }) {
  const since = new Date();
  since.setHours(0, 0, 0, 0);
  since.setDate(since.getDate() - 6);
  const sum = (type) =>
    data.movements
      .filter((m) => m.type === type && new Date(m.date) >= since)
      .reduce((n, m) => n + m.quantity, 0);
  const stats = [
    ["Total produits", data.products.length, Package, "blue", "products"],
    ["Unités en stock", data.products.reduce((n, p) => n + p.stock, 0), Layers, "purple", "products"],
    ["Entrées", sum("in"), ArrowDownLeft, "green", "movements"],
    ["Sorties", sum("out"), ArrowUpRight, "orange", "movements"],
  ];
  return (
    <>
      <div className="stats">
        {stats.map(([title, value, Icon, color, page], i) => (
          <button className="card stat" key={title} onClick={() => go(page)}>
            <span className={"tile " + color}>
              <Icon size={24} />
            </span>
            <div>
              {title}
              {i > 1 && <small> (7 j)</small>}
              <b>{number(value)}</b>
            </div>
          </button>
        ))}
      </div>
      <div className="panels">
        <Chart movements={data.movements} />
        <section className="card low">
          <div className="sectionHead">
            <h2>
              <TriangleAlert size={19} color="#df892a" />
              Stock faible <span className="count">{alerts.length}</span>
            </h2>
          </div>
          {alerts.slice(0, 4).map((p) => (
            <button
              className="lowRow"
              key={p.id}
              onClick={() => open({ kind: "movements", product: p.id })}
            >
              <ProductIcon name={p.name} />
              <div>
                <strong>{p.name}</strong>
                <small>Seuil : {p.minimum}</small>
              </div>
              <span className="badge red">
                {p.stock} restant{p.stock > 1 ? "s" : ""}
              </span>
            </button>
          ))}
          {!alerts.length && <p>Aucun produit en stock faible.</p>}
          <button className="link see" onClick={() => go("alerts")}>
            Voir toutes les alertes <ArrowRight size={16} />
          </button>
        </section>
      </div>
      <section className="card">
        <div className="sectionHead">
          <h2>Derniers mouvements</h2>
          <button className="link" onClick={() => go("movements")}>
            Voir tout <ArrowRight size={16} />
          </button>
        </div>
        <History rows={data.movements.slice(0, 5)} />
      </section>
    </>
  );
}

// GST-6, GST-7, GST-12 : Parcourir et filtrer les produits et alertes
function Listing({ page, data, alerts, open }) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("");
  const products = ["alerts", "products"].includes(page);
  const history = page === "movements";
  const rows = page === "alerts" ? alerts : data[page];
  const normalize = (s) =>
    s
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");
  const results = rows.filter(
    (r) =>
      normalize([r.name, r.product, r.ref, r.login, r.author].join(" ")).includes(
        normalize(query.trim()),
      ) &&
      (!filter || String(r.category ?? r.type) === filter),
  );
  const headers = products
    ? ["Produit", "Référence", "Catégorie", "Fournisseur", "Stock", "Seuil"]
    : page === "users"
      ? ["Nom", "Identifiant"]
      : page === "categories"
        ? ["Nom", "Produits"]
        : ["Nom", "E-mail", "Téléphone"];
  return (
    <section className="card">
      <div className="tools">
        <label className="search">
          <Search size={18} />
          <input
            placeholder={products ? "Rechercher un produit ou une référence…" : "Rechercher…"}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        {(products || history) && (
          <select aria-label="Filtrer" value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option value="">{products ? "Toutes les catégories" : "Tous les types"}</option>
            {products ? (
              data.categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))
            ) : (
              <>
                <option value="in">Entrées</option>
                <option value="out">Sorties</option>
              </>
            )}
          </select>
        )}
      </div>
      {history ? (
        <History rows={results} />
      ) : (
        <Table headers={[...headers, "Actions"]}>
          {results.map((r) => (
            <tr key={r.id}>
              <td>
                <div className="line">
                  {products && <ProductIcon name={r.name} />}
                  <strong>{r.name}</strong>
                </div>
              </td>
              {products && (
                <>
                  <td>{r.ref}</td>
                  <td>{data.categories.find((c) => c.id === r.category)?.name}</td>
                  <td>{data.suppliers.find((s) => s.id === r.supplier)?.name || "—"}</td>
                  <td>
                    <span className={"badge " + (r.stock <= r.minimum ? "red" : "green")}>
                      {r.stock}
                    </span>
                  </td>
                  <td>{r.minimum}</td>
                </>
              )}
              {page === "categories" && (
                <td>{data.products.filter((p) => p.category === r.id).length}</td>
              )}
              {page === "suppliers" && (
                <>
                  <td>{r.email || "—"}</td>
                  <td>{r.phone || "—"}</td>
                </>
              )}
              {page === "users" && <td>{r.login}</td>}
              <td>
                <div className="line">
                  {products && (
                    <button
                      title="Nouveau mouvement"
                      onClick={() => open({ kind: "movements", product: r.id })}
                    >
                      <ArrowLeftRight />
                    </button>
                  )}
                  {page !== "alerts" && (
                    <>
                      <button title="Modifier" onClick={() => open({ kind: page, row: r })}>
                        <Pencil />
                      </button>
                      <button
                        title="Supprimer"
                        className="danger"
                        onClick={() => open({ kind: page, row: r, remove: true })}
                      >
                        <Trash2 />
                      </button>
                    </>
                  )}
                </div>
              </td>
            </tr>
          ))}
        </Table>
      )}
    </section>
  );
}

function App() {
  const [data, setData] = useState();
  const [page, setPage] = useState("home");
  const [modal, open] = useState(null);
  const [menu, setMenu] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  function go(key) {
    setPage(key);
    setMenu(false);
    window.scrollTo(0, 0);
  }
  // GST-2 : Restaurer la session et rediriger vers l'espace personnel
  async function refresh() {
    try {
      setData(await api("data"));
      setError("");
    } catch (e) {
      if (e.status === 401) {
        setData(null);
        go("home");
        open(null);
      } else setError("Connexion au serveur impossible.");
    }
  }
  useEffect(() => {
    refresh();
  }, []);
  useEffect(() => {
    if (!data) return;
    const timer = setInterval(refresh, 30000);
    return () => clearInterval(timer);
  }, [data]);
  useEffect(() => {
    const timer = setTimeout(() => setNotice(""), 3000);
    return () => clearTimeout(timer);
  }, [notice]);
  if (data === undefined) return <p>{error || "Chargement…"}</p>;
  if (!data) return <Login refresh={refresh} />;
  const { user } = data;
  const alerts = data.products.filter((p) => p.stock <= p.minimum).reverse();
  const [title, , action] = pages[page];
  function navigation(keys) {
    return keys.map((key) => {
      const [label, Icon] = pages[key];
      return (
        <button key={key} className={page === key ? "active" : ""} onClick={() => go(key)}>
          <Icon />
          {label}
          {key === "alerts" && alerts.length > 0 && <span className="count">{alerts.length}</span>}
        </button>
      );
    });
  }
  return (
    <div className={menu ? "toggle" : ""}>
      <div className="shade" onClick={() => setMenu(false)} />
      <aside>
        <Brand />
        <nav>
          <h4>Menu principal</h4>
          {navigation(["home", "products", "categories", "suppliers"])}
          <h4>Stock</h4>
          {navigation(["movements", "alerts"])}
          {!!user.admin && (
            <>
              <h4>Administration</h4>
              {navigation(["users"])}
            </>
          )}
        </nav>
        <button
          className="logout"
          onClick={async () => {
            try {
              await api("logout", {});
              setData(null);
              go("home");
            } catch {
              setError("Déconnexion impossible.");
            }
          }}
        >
          <LogOut />
          Déconnexion
        </button>
      </aside>
      <main>
        <header>
          <button title="Menu" onClick={() => setMenu(!menu)}>
            <PanelLeft />
          </button>
          <span className="crumb">
            Espace de travail <ChevronRight size={15} />
          </span>
          <strong>{title}</strong>
          <button title="Alertes" className="bell" onClick={() => go("alerts")}>
            <Bell />
            {alerts.length > 0 && <i />}
          </button>
          <div className="profile">
            <span>
              {user.name
                .split(" ")
                .map((n) => n[0])
                .join("")
                .slice(0, 2)
                .toUpperCase()}
            </span>
            <div>
              <strong>{user.name}</strong>
              <small>{user.admin ? "Administrateur" : "Employé"}</small>
            </div>
          </div>
        </header>
        <article>
          <div className="heading">
            <div>
              <h1>{title}</h1>
              {page === "home" ? (
                <div className="date">
                  <CalendarDays size={16} />
                  <span>{dateLabel(new Date())}</span>
                </div>
              ) : (
                <p>
                  {
                    {
                      products: "Consultez et gérez votre catalogue.",
                      categories: "Organisez les produits par catégorie.",
                      suppliers: "Gérez vos fournisseurs et leurs coordonnées.",
                      users: "Gérez les comptes des employés.",
                      movements: "Historique des entrées et sorties de stock.",
                      alerts: "Produits dont le stock atteint le seuil ou passe en dessous.",
                    }[page]
                  }
                </p>
              )}
            </div>
            <button className="primary" onClick={() => open({ kind: action ? page : "movements" })}>
              <Plus size={19} />
              {action || "Nouveau mouvement"}
            </button>
          </div>
          {error && <p role="alert">{error}</p>}
          {page === "home" ? (
            <Dashboard {...{ alerts, data, go, open }} />
          ) : (
            <Listing key={page} {...{ page, alerts, data, open }} />
          )}
        </article>
      </main>
      {modal && <Editor {...{ modal, data, refresh }} close={() => open(null)} success={setNotice} />}
      {notice && (
        <div className="toast" role="status">
          {notice}
        </div>
      )}
    </div>
  );
}
// GST-2, GST-3 : Garder les messages de validation en français
document.addEventListener(
  "invalid",
  (event) => {
    const input = event.target;
    const validity = input.validity;
    let message = "Vérifiez la valeur saisie.";
    if (validity.valueMissing) message = "Veuillez remplir ce champ.";
    else if (validity.typeMismatch) message = "Saisissez une adresse e-mail valide.";
    else if (validity.tooShort) message = "Utilisez au moins " + input.minLength + " caractères.";
    else if (input.type === "number")
      message = "Saisissez un nombre entier supérieur ou égal à " + input.min + ".";
    input.setCustomValidity(message);
  },
  true,
);
document.addEventListener("input", (event) => event.target.setCustomValidity?.(""));
createRoot(document.getElementById("root")).render(<App />);
