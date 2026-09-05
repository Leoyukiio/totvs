// PostgreSQL embutido para desenvolvimento — não requer Docker nem instalação.
// Inicia um servidor Postgres local em ./.pgdata na porta 5432 e o mantém no ar.
//
// Uso:  npm run db:local   (deixe rodando em um terminal)
// Pare com Ctrl+C.

import EmbeddedPostgres from "embedded-postgres";
import { existsSync } from "node:fs";
import net from "node:net";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.join(__dirname, "..", ".pgdata");
const PORT = 5432;

// Verifica se já há algo escutando na porta (ex.: um Postgres já rodando)
function isPortInUse(port) {
  return new Promise((resolve) => {
    const socket = net.createConnection({ port, host: "127.0.0.1" });
    socket.setTimeout(1000);
    socket.once("connect", () => {
      socket.destroy();
      resolve(true);
    });
    socket.once("timeout", () => {
      socket.destroy();
      resolve(false);
    });
    socket.once("error", () => resolve(false));
  });
}

const pg = new EmbeddedPostgres({
  databaseDir: dataDir,
  user: "totvs",
  password: "totvs",
  port: 5432,
  persistent: true,
});

async function main() {
  // Se a porta 5432 já responde, provavelmente há um Postgres rodando.
  if (await isPortInUse(PORT)) {
    console.log(`🟡 Já existe um PostgreSQL escutando em localhost:${PORT}.`);
    console.log("   O banco provavelmente já está no ar — não precisa iniciar de novo.");
    console.log("   Pode rodar direto:  npm run dev");
    console.log("");
    console.log("   (Se quiser reiniciar este servidor embutido, pare o processo");
    console.log("    'postgres' que está usando a porta 5432 e rode 'npm run db:local' de novo.)");
    process.exit(0);
  }

  const firstRun = !existsSync(dataDir);

  if (firstRun) {
    console.log("📦 Inicializando cluster PostgreSQL em .pgdata (só na 1ª vez)...");
    await pg.initialise();
  }

  await pg.start();
  console.log("🟢 PostgreSQL embutido rodando em localhost:5432 (user: totvs)");

  // cria o banco da aplicação se ainda não existir
  try {
    await pg.createDatabase("totvs_atende");
    console.log("🗄️  Banco 'totvs_atende' criado.");
  } catch (e) {
    if (String(e?.message || e).includes("already exists")) {
      console.log("🗄️  Banco 'totvs_atende' já existe.");
    } else {
      console.log("ℹ️  createDatabase:", e?.message || e);
    }
  }

  console.log("");
  console.log("Deixe este terminal aberto. Em outro terminal, rode:");
  console.log("  npm run setup   (na primeira vez — cria tabelas e popula dados)");
  console.log("  npm run dev     (inicia a aplicação)");
  console.log("");
  console.log("Pressione Ctrl+C para parar o banco.");

  const shutdown = async () => {
    console.log("\n🔻 Parando PostgreSQL...");
    try {
      await pg.stop();
    } catch {}
    process.exit(0);
  };
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);

  // mantém o processo vivo
  await new Promise(() => {});
}

main().catch((e) => {
  const msg = String(e?.message || e);
  console.error("❌ Falha ao iniciar o PostgreSQL embutido.");
  if (msg.includes("postmaster.pid")) {
    console.error("");
    console.error("   Parece haver um lock antigo. Se NENHUM Postgres estiver rodando,");
    console.error("   apague o arquivo de lock e tente de novo:");
    console.error("     Remove-Item .pgdata\\postmaster.pid");
    console.error("     npm run db:local");
  } else {
    console.error(e);
  }
  process.exit(1);
});
