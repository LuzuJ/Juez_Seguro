// Cliente del gateway y manejo de la sesión institucional.
//
// La sesión se emite tras el login OIDC (el gateway redirige a /app con la
// credencial HMAC en el fragmento #sesion=<base64url json>). Aquí se lee, se
// guarda en sessionStorage (se borra al cerrar la pestaña) y se adjunta en cada
// petición al gateway. NUNCA se usa localStorage (persistiría la credencial).

const API = (import.meta as { env?: Record<string, string> }).env?.VITE_API_URL ?? "/api";
const CLAVE_SESION = "juez.sesion";

export interface Sesion {
  sujeto: string;
  nonce: string;
  expira: number;
  firma: string;
}

// esSesionValida valida en tiempo de ejecución la forma de una sesión leída de
// una fuente no confiable (el fragmento de la URL o sessionStorage). El cast de
// TypeScript no comprueba nada en runtime, así que se verifica campo por campo,
// espejo del "fail closed" del servidor (internal/sesion/token.go).
function esSesionValida(x: unknown): x is Sesion {
  if (typeof x !== "object" || x === null) return false;
  const s = x as Record<string, unknown>;
  return (
    typeof s.sujeto === "string" && s.sujeto.length > 0 &&
    typeof s.nonce === "string" && s.nonce.length > 0 &&
    typeof s.firma === "string" && s.firma.length > 0 &&
    typeof s.expira === "number" && Number.isFinite(s.expira)
  );
}

// capturarSesionDelFragmento lee la sesión del #sesion=... tras el callback OIDC
// y limpia la URL (para que la credencial no quede en el historial ni se
// comparta al copiar el enlace).
export function capturarSesionDelFragmento(): void {
  const hash = window.location.hash;
  const marca = "#sesion=";
  if (!hash.startsWith(marca)) return;
  try {
    const json = atob(base64urlAStandard(hash.slice(marca.length)));
    const parseado: unknown = JSON.parse(json);
    if (esSesionValida(parseado)) {
      sessionStorage.setItem(CLAVE_SESION, JSON.stringify(parseado));
    }
  } catch {
    /* fragmento inválido: se ignora */
  }
  history.replaceState(null, "", window.location.pathname);
}

export function sesionActual(): Sesion | null {
  const crudo = sessionStorage.getItem(CLAVE_SESION);
  if (!crudo) return null;
  try {
    const parseado: unknown = JSON.parse(crudo);
    return esSesionValida(parseado) ? parseado : null;
  } catch {
    return null;
  }
}

export function cerrarSesion(): void {
  sessionStorage.removeItem(CLAVE_SESION);
}

export function irALogin(): void {
  window.location.href = `${API}/oauth/login`;
}

export class ErrorAPI extends Error {
  constructor(
    public estado: number,
    mensaje: string,
  ) {
    super(mensaje);
  }
}

// postAutenticado envía una petición al gateway adjuntando la sesión. Un 401/403
// indica sesión inválida o rol insuficiente; el llamador decide cómo mostrarlo.
export async function postAutenticado<T>(ruta: string, cuerpo: Record<string, unknown>): Promise<T> {
  const sesion = sesionActual();
  if (!sesion) throw new ErrorAPI(401, "sin sesión");
  const resp = await fetch(`${API}${ruta}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ sesion, ...cuerpo }),
  });
  return leerRespuesta<T>(resp);
}

async function leerRespuesta<T>(resp: Response): Promise<T> {
  const texto = await resp.text();
  const datos = texto ? JSON.parse(texto) : {};
  if (!resp.ok) {
    throw new ErrorAPI(resp.status, (datos as { error?: string }).error ?? `error ${resp.status}`);
  }
  return datos as T;
}

function base64urlAStandard(s: string): string {
  return s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4);
}
