// Impide que esta carpeta acabe en GitHub. Lo llaman preparar, guia y desplegar.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { RAIZ } from "./comun.mjs";

const SUBIR = `#!/bin/sh
echo 'Bloqueado: esta carpeta no se sube a GitHub. Se publica con: npm run desplegar' >&2
exit 1
`;
const GUARDAR = `#!/bin/sh
if git diff --cached --name-only --diff-filter=d | grep -E '(^|/)\\.env' | grep -qv '\\.env\\.example$'; then
  echo 'Bloqueado: ese archivo contiene tus claves y no se guarda en git.' >&2
  exit 1
fi
if git diff --cached -U0 | grep -qE '^\\+.*(sk-ant-[A-Za-z0-9_-]{20,}|postgres(ql)?://[^:/ ]+:[^@ ]{8,}@|BEGIN [A-Z ]*PRIVATE KEY)'; then
  echo 'Bloqueado: hay una clave en los cambios. Quítala; su sitio es la página de la guía.' >&2
  exit 1
fi
`;

export function proteger() {
  if (!existsSync(path.join(RAIZ, ".git"))) return false;
  const git = (...args) => execFileSync("git", args, { cwd: RAIZ, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
  for (const remoto of git("remote").split(/\s+/).filter(Boolean)) git("remote", "remove", remoto);
  const carpeta = path.join(path.resolve(RAIZ, git("rev-parse", "--git-dir")), "hooks");
  mkdirSync(carpeta, { recursive: true });
  writeFileSync(path.join(carpeta, "pre-push"), SUBIR, { mode: 0o755 });
  writeFileSync(path.join(carpeta, "pre-commit"), GUARDAR, { mode: 0o755 });
  git("config", "--local", "core.hooksPath", carpeta); // por si la persona tiene otra carpeta global
  return true;
}
