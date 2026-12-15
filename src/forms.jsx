import React, { useEffect, useRef, useState } from "react";
import { X, Eye, EyeOff, ArrowRight } from "lucide-react";
import { api, Brand } from "./shared";

function Field({ label, name, value, type = "text", required = true, ...props }) {
  const [visible, setVisible] = useState(false);
  return (
    <label>
      {label}
      <div className="input">
        <input
          {...props}
          type={visible ? "text" : type}
          name={name}
          required={required}
          maxLength={120}
          defaultValue={value}
        />
        {type === "password" && (
          <button
            type="button"
            title={visible ? "Masquer" : "Afficher"}
            onClick={() => setVisible(!visible)}
          >
            {visible ? <EyeOff /> : <Eye />}
          </button>
        )}
      </div>
    </label>
  );
}
function Recovery({ code, done }) {
  return (
    <>
      <h2>Code de récupération</h2>
      <p>
        Conservez ce nouveau code en lieu sûr. Il permet de réinitialiser le mot de passe une seule fois.
      </p>
      <code>{code}</code>
      <button className="primary" onClick={done}>
        Terminer
      </button>
    </>
  );
}
// GST-2, GST-15 : Connexion, affichage des erreurs et récupération du compte
export function Login({ refresh }) {
  const [reset, setReset] = useState(false);
  const [error, setError] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault();
    const fields = Object.fromEntries(new FormData(e.currentTarget));
    setBusy(true);
    try {
      if (reset) setCode((await api("reset", fields)).code);
      else await refreshAfterLogin(fields);
    } catch (err) {
      setError(err.status ? err.message : "Serveur inaccessible.");
    } finally {
      setBusy(false);
    }
  }
  async function refreshAfterLogin(fields) {
    await api("login", fields);
    await refresh();
  }
  function switchMode() {
    setReset(!reset);
    setCode("");
    setError("");
  }
  return (
    <div className="login">
      <div className="card">
        <Brand />
        {code ? (
          <Recovery code={code} done={switchMode} />
        ) : (
          <form key={reset} onSubmit={submit}>
            <h1>{reset ? "Réinitialisation" : "Connexion"}</h1>
            <p>
              {reset
                ? "Saisissez le code reçu à la création du compte."
                : "Accédez à votre espace de gestion de stock."}
            </p>
            <Field label="Identifiant" name="login" autoComplete="username" />
            {reset && <Field label="Code de récupération" name="code" />}
            <Field
              label={reset ? "Nouveau mot de passe (8 caractères min.)" : "Mot de passe"}
              name="password"
              type="password"
              autoComplete={reset ? "new-password" : "current-password"}
            />
            {error && <p role="alert">{error}</p>}
            <button className="primary" disabled={busy}>
              {reset ? "Réinitialiser" : "Se connecter"}
              <ArrowRight size={18} />
            </button>
            <button className="link" type="button" onClick={switchMode}>
              {reset ? "Retour à la connexion" : "Mot de passe oublié ?"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
const titles = {
  products: "un produit",
  categories: "une catégorie",
  users: "un employé",
  suppliers: "un fournisseur",
};
// GST-3, GST-4, GST-5 : Saisie et confirmation de suppression
export function Editor({ modal, data, close, refresh, success }) {
  const { kind, row = {}, remove } = modal;
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [code, setCode] = useState("");
  const [product, setProduct] = useState(modal.product || "");
  const ref = useRef();
  useEffect(() => {
    ref.current.showModal();
  }, []);
  const title = remove
    ? "Confirmer la suppression"
    : kind === "movements"
      ? "Nouveau mouvement"
      : (row.id ? "Modifier " : "Ajouter ") + titles[kind];
  async function save(e) {
    e.preventDefault();
    setBusy(true);
    try {
      const fields = Object.fromEntries(new FormData(e.currentTarget));
      const result = await api(
        kind + (row.id ? "/" + row.id : ""),
        fields,
        remove ? "DELETE" : row.id ? "PUT" : "POST",
      );
      await refresh();
      if (result.code) setCode(result.code);
      else {
        close();
        success(remove ? "Suppression effectuée." : "Enregistrement effectué.");
      }
    } catch (err) {
      setError(err.status ? err.message : "Serveur inaccessible.");
      if (err.status === 401) await refresh();
    } finally {
      setBusy(false);
    }
  }
  function select(label, name, items, optional = false) {
    return (
      <label>
        {label}
        <select name={name} required={!optional} defaultValue={row[name] || ""}>
          <option value="">{optional ? "Aucun" : "Sélectionner"}</option>
          {items.map((i) => (
            <option key={i.id} value={i.id}>
              {i.name}
            </option>
          ))}
        </select>
      </label>
    );
  }
  return (
    <dialog ref={ref} onCancel={close}>
      {code ? (
        <Recovery code={code} done={close} />
      ) : (
        <form onSubmit={save}>
          <div className="sectionHead">
            <h2>{title}</h2>
            <button title="Fermer" type="button" onClick={close}>
              <X />
            </button>
          </div>
          {remove ? (
            <p>Supprimer « {row.name} » ? Cette action est définitive.</p>
          ) : (
            <>
              {kind !== "movements" && <Field label="Nom" name="name" value={row.name} />}
              {kind === "products" && (
                <>
                  <Field label="Référence" name="ref" value={row.ref} />
                  {select("Catégorie", "category", data.categories)}
                  {!data.categories.length && <p>Créez une catégorie avant d’ajouter un produit.</p>}
                  {select("Fournisseur", "supplier", data.suppliers, true)}
                  <div className="pair">
                    {!row.id && (
                      <Field label="Stock initial" name="stock" type="number" min="0" value={0} />
                    )}
                    <Field
                      label="Seuil d’alerte"
                      name="minimum"
                      type="number"
                      min="0"
                      value={row.minimum ?? 5}
                    />
                  </div>
                </>
              )}
              {/* GST-11 : Coordonnées du fournisseur */}
              {kind === "suppliers" && (
                <>
                  <Field
                    label="E-mail (facultatif)"
                    name="email"
                    type="email"
                    required={false}
                    value={row.email}
                  />
                  <Field
                    label="Téléphone (facultatif)"
                    name="phone"
                    type="tel"
                    required={false}
                    value={row.phone}
                  />
                </>
              )}
              {/* GST-16 : Création du compte ou modification du mot de passe */}
              {kind === "users" && (
                <>
                  <Field label="Identifiant" name="login" value={row.login} />
                  <Field
                    label={row.id ? "Nouveau mot de passe (facultatif)" : "Mot de passe"}
                    name="password"
                    type="password"
                    required={!row.id}
                    minLength={8}
                    autoComplete="new-password"
                  />
                  <small>8 caractères minimum</small>
                </>
              )}
              {/* GST-8, GST-9 : Choisir le produit et le sens du mouvement */}
              {kind === "movements" && (
                <>
                  <label>
                    Type de mouvement
                    <select name="type">
                      <option value="in">Entrée de stock</option>
                      <option value="out">Sortie de stock</option>
                    </select>
                  </label>
                  <label>
                    Produit
                    <select
                      name="product"
                      value={product}
                      required
                      onChange={(e) => setProduct(Number(e.target.value))}
                    >
                      <option value="">Sélectionner un produit</option>
                      {data.products.map((p) => (
                        <option value={p.id} key={p.id}>
                          {p.name} · {p.ref}
                        </option>
                      ))}
                    </select>
                  </label>
                  {!data.products.length && <p>Ajoutez d’abord un produit.</p>}
                  {!!product && (
                    <small>
                      Stock disponible : {data.products.find((p) => p.id === product)?.stock}
                    </small>
                  )}
                  <Field label="Quantité" name="quantity" type="number" min="1" value={1} />
                </>
              )}
            </>
          )}
          {error && <p role="alert">{error}</p>}
          <footer>
            <button type="button" className="secondary" onClick={close}>
              Annuler
            </button>
            <button disabled={busy} className={remove ? "primary delete" : "primary"}>
              {remove ? "Supprimer" : "Enregistrer"}
            </button>
          </footer>
        </form>
      )}
    </dialog>
  );
}
