import React from "react";
import { Layers } from "lucide-react";
// GST-2 : Partager l’identité visuelle et les appels au serveur
export function Brand() {
  return (
    <div className="brand">
      <span>
        <Layers size={24} />
      </span>
      Gestion de Stock
    </div>
  );
}
export async function api(path, body, method) {
  const response = await fetch("/api/" + path, {
    method: method || (body ? "POST" : "GET"),
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const result = await response.json();
  if (!response.ok) throw Object.assign(new Error(result.error), { status: response.status });
  return result;
}
